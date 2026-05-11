"""
Provider adapters. Each is best-effort fire-and-forget; Celery retries on raise.
Real implementations call Postmark / Clickatell / BulkSMS.
"""
import logging
log = logging.getLogger(__name__)


def send_email(to: str, subject: str, body: str):
    log.info("email -> %s: %s", to, subject)
    # TODO: postmarker / Postmark API call
    return True


def send_whatsapp(to_msisdn: str, template_name: str, vars: dict):
    log.info("wa -> %s: %s %s", to_msisdn, template_name, vars)
    # TODO: Clickatell WhatsApp Business API
    return True


def send_sms(to_msisdn: str, body: str):
    log.info("sms -> %s: %s", to_msisdn, body)
    return True
