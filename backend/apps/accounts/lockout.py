"""
Custom django-axes lockout response.

Default axes returns HTML — our API needs a JSON 403 the frontend can render
into a friendly toast / banner.

Wired via settings.AXES_LOCKOUT_CALLABLE = "apps.accounts.lockout.lockout_response".
"""
from django.http import JsonResponse


def lockout_response(request, credentials, *args, **kwargs):
    cooloff_minutes = 15  # mirrors AXES_COOLOFF_TIME = 0.25 hours
    return JsonResponse(
        {
            "error": {
                "code": "account_locked",
                "message": (
                    "Too many failed attempts. Your account is temporarily locked. "
                    f"Try again in {cooloff_minutes} minutes or contact your "
                    "Company Admin to reset."
                ),
                "cooloff_minutes": cooloff_minutes,
            }
        },
        status=403,
    )
