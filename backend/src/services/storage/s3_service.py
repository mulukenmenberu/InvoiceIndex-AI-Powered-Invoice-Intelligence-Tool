"""Amazon S3 service for invoice document storage and presigned URLs."""

from typing import Any

from botocore.exceptions import ClientError

from src.core.config import get_settings
from src.core.logging import logger
from src.services.aws.client_factory import get_s3_client


class S3Service:
    """Encapsulates all interaction with Amazon S3 for invoice storage."""

    def __init__(self, s3_client: Any = None, bucket_name: str | None = None) -> None:
        self.settings = get_settings()
        self.client = s3_client or get_s3_client()
        self.bucket = bucket_name or self.settings.s3_invoice_bucket

    def generate_presigned_upload_url(
        self,
        s3_key: str,
        content_type: str,
        expires_in: int | None = None,
    ) -> str:
        """Generate a time-limited presigned S3 PUT URL for direct client upload."""
        expiration = expires_in or self.settings.presigned_url_expiration_seconds
        try:
            url: str = self.client.generate_presigned_url(
                ClientMethod="put_object",
                Params={
                    "Bucket": self.bucket,
                    "Key": s3_key,
                    "ContentType": content_type,
                    # ServerSideEncryption is intentionally omitted — the bucket's
                    # default KMS encryption policy applies automatically, and
                    # including it in the presigned params would require the browser
                    # to send an x-amz-server-side-encryption header that breaks
                    # the CORS preflight from web clients.
                },
                ExpiresIn=expiration,
            )
            return url
        except ClientError as e:
            logger.error(f"Failed to generate presigned upload URL for key {s3_key}: {e}")
            raise

    def generate_presigned_download_url(
        self,
        s3_key: str,
        expires_in: int | None = None,
    ) -> str:
        """Generate a time-limited presigned S3 GET URL for secure document viewing."""
        expiration = expires_in or self.settings.presigned_url_expiration_seconds
        try:
            url: str = self.client.generate_presigned_url(
                ClientMethod="get_object",
                Params={
                    "Bucket": self.bucket,
                    "Key": s3_key,
                },
                ExpiresIn=expiration,
            )
            return url
        except ClientError as e:
            logger.error(f"Failed to generate presigned download URL for key {s3_key}: {e}")
            raise

    def get_document_bytes(self, s3_key: str) -> tuple[bytes, str]:
        """Fetch raw invoice document bytes and its content type from S3."""
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=s3_key)
            content_type = response.get("ContentType", "application/pdf")
            data = response["Body"].read()
            return data, content_type
        except ClientError as e:
            logger.error(f"Failed to read S3 object {s3_key}: {e}")
            raise

    def delete_document(self, s3_key: str) -> None:
        """Delete an invoice document from S3."""
        try:
            self.client.delete_object(Bucket=self.bucket, Key=s3_key)
            logger.info(f"Deleted S3 object: {s3_key}")
        except ClientError as e:
            logger.error(f"Failed to delete S3 object {s3_key}: {e}")
            raise
