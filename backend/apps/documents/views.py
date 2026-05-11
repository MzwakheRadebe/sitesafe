import boto3
from datetime import datetime
from django.conf import settings
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsSafetyStaff
from .models import DocumentType, WorkerDocument, CompanyDocument
from .serializers import DocumentTypeSerializer, WorkerDocumentSerializer, CompanyDocumentSerializer


class DocumentTypeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = DocumentType.objects.all().order_by("name")
    serializer_class = DocumentTypeSerializer


class WorkerDocumentViewSet(viewsets.ModelViewSet):
    serializer_class = WorkerDocumentSerializer
    permission_classes = [IsSafetyStaff]

    def get_queryset(self):
        qs = WorkerDocument.objects.select_related("document_type", "worker", "uploaded_by")
        worker = self.request.query_params.get("worker")
        if worker: qs = qs.filter(worker_id=worker)
        st = self.request.query_params.get("status")
        if st: qs = qs.filter(status=st)
        return qs.order_by("expiry_date")

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        doc = self.get_object()
        doc.status = WorkerDocument.Status.APPROVED
        doc.approved_by = request.user
        doc.approved_at = timezone.now()
        doc.save(update_fields=["status", "approved_by", "approved_at"])
        return Response(self.get_serializer(doc).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        doc = self.get_object()
        doc.status = WorkerDocument.Status.REJECTED
        doc.rejection_reason = request.data.get("reason", "")[:1000]
        doc.save(update_fields=["status", "rejection_reason"])
        return Response(self.get_serializer(doc).data)


class CompanyDocumentViewSet(viewsets.ModelViewSet):
    serializer_class = CompanyDocumentSerializer
    permission_classes = [IsSafetyStaff]

    def get_queryset(self):
        return CompanyDocument.objects.select_related("document_type").order_by("expiry_date")


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def presign_upload(request):
    """
    Issue a pre-signed S3 URL so the browser uploads directly to S3
    (servers never touch file bytes — guide §10 §5).
    """
    filename = request.data.get("filename", "upload.bin")
    mime = request.data.get("content_type", "application/octet-stream")
    key = f"tenants/{request.user.tenant_id}/{datetime.utcnow():%Y/%m/%d}/{filename}"
    s3 = boto3.client("s3", region_name=settings.AWS_REGION)
    url = s3.generate_presigned_url(
        "put_object",
        Params={"Bucket": settings.S3_BUCKET, "Key": key, "ContentType": mime,
                "ServerSideEncryption": "aws:kms"},
        ExpiresIn=300,
    )
    return Response({"upload_url": url, "key": key,
                     "public_url": f"s3://{settings.S3_BUCKET}/{key}"})
