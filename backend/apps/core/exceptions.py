"""
Friendly error envelope. Per guide §11: error messages tell the user *what to do*.
"""
from rest_framework.views import exception_handler
from rest_framework.response import Response


def friendly_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return Response({"error": {"code": "internal", "message": "Something went wrong on our side."}},
                        status=500)
    code = getattr(exc, "default_code", "error")
    detail = response.data
    if isinstance(detail, dict) and "detail" in detail:
        message = str(detail["detail"])
    else:
        message = "Please review the highlighted fields."
    response.data = {"error": {"code": code, "message": message, "fields": detail}}
    return response
