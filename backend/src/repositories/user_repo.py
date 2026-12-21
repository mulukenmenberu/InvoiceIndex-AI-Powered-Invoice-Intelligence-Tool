"""DynamoDB repository for user profiles and credentials."""

from typing import Any

from boto3.dynamodb.conditions import Key
from datetime import UTC, datetime
from botocore.exceptions import ClientError

from src.core.config import get_settings
from src.core.logging import logger
from src.models.user import User
from src.services.aws.client_factory import get_dynamodb_resource


class UserRepository:
    """Manages User account records and lookups in DynamoDB."""

    def __init__(self, dynamodb_resource: Any = None, table_name: str | None = None) -> None:
        self.settings = get_settings()
        self.resource = dynamodb_resource or get_dynamodb_resource()
        self.table = self.resource.Table(table_name or self.settings.dynamodb_user_table)

    def save(self, user: User) -> None:
        """Persist user account."""
        try:
            item = user.to_dynamodb_item()
            self.table.put_item(Item=item)
            logger.info(f"Saved user {user.user_id} ({user.email})")
        except ClientError as e:
            logger.error(f"Failed to save user {user.user_id}: {e}")
            raise

    def get_daily_upload_quota(self, user_id: str) -> dict[str, int | str]:
        """Read the user's UTC-daily upload reservation count."""
        date_key = datetime.now(UTC).strftime("%Y-%m-%d")
        try:
            response = self.table.get_item(Key={"pk": f"USER#{user_id}", "sk": f"UPLOAD_QUOTA#{date_key}"})
            item = response.get("Item") or {}
            return {"date": date_key, "used": int(item.get("upload_count", 0)), "limit": 3}
        except ClientError:
            raise

    def reserve_daily_upload(self, user_id: str) -> dict[str, int | str]:
        """Atomically reserve one of the user's three daily upload slots."""
        date_key = datetime.now(UTC).strftime("%Y-%m-%d")
        key = {"pk": f"USER#{user_id}", "sk": f"UPLOAD_QUOTA#{date_key}"}
        try:
            response = self.table.update_item(
                Key=key,
                UpdateExpression="SET upload_count = if_not_exists(upload_count, :zero) + :one, quota_date = :date",
                ConditionExpression="attribute_not_exists(upload_count) OR upload_count < :limit",
                ExpressionAttributeValues={":zero": 0, ":one": 1, ":limit": 3, ":date": date_key},
                ReturnValues="ALL_NEW",
            )
            used = int(response["Attributes"].get("upload_count", 0))
            return {"date": date_key, "used": used, "limit": 3, "allowed": True}
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException":
                return {"date": date_key, "used": 3, "limit": 3, "allowed": False}
            raise

    def release_daily_upload(self, user_id: str) -> dict[str, int | str]:
        """Release a reserved slot after cancellation or processing failure."""
        date_key = datetime.now(UTC).strftime("%Y-%m-%d")
        try:
            response = self.table.update_item(
                Key={"pk": f"USER#{user_id}", "sk": f"UPLOAD_QUOTA#{date_key}"},
                UpdateExpression="SET upload_count = if_not_exists(upload_count, :zero) - :one",
                ConditionExpression="attribute_exists(upload_count) AND upload_count > :zero",
                ExpressionAttributeValues={":zero": 0, ":one": 1},
                ReturnValues="ALL_NEW",
            )
            used = max(int(response["Attributes"].get("upload_count", 0)), 0)
            return {"date": date_key, "used": used, "limit": 3}
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException":
                return {"date": date_key, "used": 0, "limit": 3}
            raise

    def get_by_id(self, user_id: str) -> User | None:
        """Retrieve user by unique user_id."""
        try:
            response = self.table.get_item(
                Key={
                    "pk": f"USER#{user_id}",
                    "sk": "PROFILE",
                }
            )
            item = response.get("Item")
            if not item:
                return None
            return User.from_dynamodb_item(item)
        except ClientError as e:
            logger.error(f"Failed to get user by id {user_id}: {e}")
            raise

    def get_by_email(self, email: str) -> User | None:
        """Find user by email using GSI1 index."""
        try:
            response = self.table.query(
                IndexName="GSI1",
                KeyConditionExpression=Key("gsi1pk").eq(f"EMAIL#{email.lower()}")
                & Key("gsi1sk").eq("PROFILE"),
                Limit=1,
            )
            items = response.get("Items", [])
            if not items:
                return None
            return User.from_dynamodb_item(items[0])
        except ClientError as e:
            logger.error(f"Failed to get user by email {email}: {e}")
            raise
