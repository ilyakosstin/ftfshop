from ftfshop import db, bcrypt, app, login_manager, json_response, json_login_required, admins_only
from flask_login import current_user, login_required
from flask import request
from ftfshop.auth import User
import json
import config
from yoomoney import Client, Quickpay
import uuid

yoomoney_client = Client(config.yoomoney_token)


class YooMoneyOperation(db.Model):
    label = db.Column(db.String(100), primary_key=True)
    user_id = db.Column(db.Integer(), db.ForeignKey('user.id'), nullable=False)
    payload_json = db.Column(db.String(1000), nullable=False)
    type = db.Column(db.String(20))
    user = db.relationship('User', backref='yoomoney_operations')

    def to_dict(self):
        payload = None
        
        try:
            payload = json.loads(self.payload_json)
        except:
            pass

        return {
            'label': self.label,
            'payload': payload,
            'user': self.user,
            'type': self.type
        }


def get_ym_operation(label):
    history = yoomoney_client.operation_history(label=label)
    return None if len(history.operations) == 0 else history.operations[0]


def get_successful_operations(user, type, commit=False):
    db_operations = YooMoneyOperation.query.filter_by(user_id=user.id, type=type).all()
    result = []

    for db_oper in db_operations:
        ym_oper = get_ym_operation(db_oper.label)
        
        if ym_oper is None or ym_oper.status != 'success':
            continue

        result.append({
            'payload': db_oper.to_dict()['payload'],
            'ym': ym_oper
        })
        db.session.delete(db_oper)

    if commit:
        db.session.commit()

    return result


def create_operation(user, amount, type, payload):
    label = uuid.uuid4().hex
    db_oper = YooMoneyOperation(label=label, user=user, 
                                type=type, payload_json=json.dumps(payload))
    db.session.add(db_oper)
    db.session.commit()

    quickpay = Quickpay(
        receiver=config.yoomoney_account_id,
        quickpay_form="shop",
        targets='Пополнение баланса',
        paymentType="SB",
        sum=amount,
        label=label
    )

    return quickpay.base_url


@app.route('/pay/deposit/<float:amount>')
@login_required
def route_deposit(amount):
    amount = round(amount, 2)

    if amount == 0:
        return json_response(False, error='INVALID_AMOUNT')

    url = create_operation(current_user, amount, 'DEPOSIT', {'amount': amount})

    return json_response(True, url=url)


@app.route('/pay/get_paid_deposit')
@login_required
def route_get_paid_deposit():
    operations = get_successful_operations(current_user, 'DEPOSIT')
    sum_ = 0

    for oper in operations:
        sum_ += oper['payload']['amount']

    current_user.balance += sum_
    
    db.session.commit()

    return json_response(True, sum=sum_)


@app.route('/pay/gimme/<int:amount>')
@login_required
def route_gimme(amount):
    current_user.balance += amount
    db.session.commit()
    return json_response(True)


@app.route('/pay/give_money', methods=['POST'])
@admins_only
def route_give_money():
    roblox_id = request.json.get('roblox_id')
    amount = round(request.json.get('amount', 0), 2)

    user = User.query.filter_by(roblox_id=roblox_id).first()

    if user is None:
        return json_response(False, error='USER_NOT_FOUND')
    elif amount <= 0 or amount > 10e+6:
        return json_response(False, error='INVALID_DATA')
    
    user.balance += amount
    db.session.commit()
    
    return json_response(True)


