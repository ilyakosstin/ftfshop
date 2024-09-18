from ftfshop import db, app, json_response, admins_only
from ftfshop.utils import now_utc
from flask_login import current_user
from flask import request
from email.message import EmailMessage
import ssl
import smtplib
import uuid
import json
import config



def send_email(to_email, subject='', content=''):
    context = ssl.create_default_context()
    smtp = smtplib.SMTP_SSL('smtp.gmail.com', 465, context=context)
    smtp.login(config.email_sender, config.email_app_pw)

    email = EmailMessage()
    email['From'] = config.email_sender
    email['To'] = to_email
    email['Subject'] = subject
    email.set_content(content)
    
    smtp.sendmail(config.email_sender, to_email, email.as_string())

    smtp.quit()


class EmailConfirmation(db.Model):
    key = db.Column(db.String(100), primary_key=True)
    type = db.Column(db.String(20), nullable=False)
    datetime = db.Column(db.DateTime(), default=lambda: now_utc())
    payload_json = db.Column(db.String(512), nullable=False)

    @property
    def payload(self):
        return json.loads(self.payload_json)


class EmailConfirmationManager:
    @property
    def confirmations(self):
        return EmailConfirmation.query.all()

    def remove_old(self):
        now = now_utc().replace(tzinfo=None)

        for conf in self.confirmations:
            if (now - conf.datetime).seconds / 60 > config.email_conf_lifetime_minutes:
                db.session.delete(conf)
        db.session.commit()

    def send(self, email_address, subject, content, payload, type='register'):
        key = uuid.uuid4().hex

        send_email(
            email_address,
            subject=subject,
            content=content.format(key=key)
        )

        conf = EmailConfirmation(key=key, type=type, payload_json=json.dumps(payload))

        db.session.add(conf)
        db.session.commit()

    def complete(self, key):
        self.remove_old()

        conf = EmailConfirmation.query.get(key)

        if conf is None:
            return None
        
        payload = conf.payload

        db.session.delete(conf)
        db.session.commit()

        return payload


email_confirmation_manager = EmailConfirmationManager()


@app.route('/email/send', methods=['POST'])
@admins_only
def route_send():
    email = request.json.get('email')
    body = request.json.get('body', '')
    subject = request.json.get('subject', '')

    send_email(email, subject, body)

    return json_response(True)

