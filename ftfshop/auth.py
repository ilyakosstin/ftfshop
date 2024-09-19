from ftfshop import login_manager, db, app, bcrypt, json_response, path_address, json_login_required, admins_only
from flask import request
import config
import datetime
from flask_login import login_user, UserMixin, current_user, login_required, logout_user, AnonymousUserMixin
import re
from ftfshop.email import email_confirmation_manager

@login_manager.user_loader
def load_user(user_id):
    u = User.query.get(int(user_id))
    return u


class AnonymousUser(AnonymousUserMixin):
    id = None


login_manager.anonymous_user = AnonymousUser


class User(db.Model, UserMixin):
    id = db.Column(db.Integer(), primary_key=True)
    balance = db.Column(db.Float(2), default=0)
    roblox_id = db.Column(db.String(length=21), nullable=False)
    friend_id = db.Column(db.Integer(), db.ForeignKey('user.id'))
    email = db.Column(db.String(length=100), nullable=False)
    password_hash = db.Column(db.String(length=60))
    registration_date = db.Column(db.Date, nullable=False, default=lambda: datetime.date.today())
    is_admin = db.Column(db.Boolean(), default=False)

    friend = db.relationship('User', foreign_keys=[friend_id], uselist=False)

    def to_dict(self):
        return {
            'id': self.id,
            'roblox_id': self.roblox_id,
            'email': self.email,
            'balance': self.balance,
            'is_admin': self.is_admin
        }

    @property
    def password(self):
        raise NotImplementedError()

    @password.setter
    def password(self, plain_text_password):
        self.password_hash = bcrypt.generate_password_hash(plain_text_password).decode('utf-8')

    def check_password(self, plain_text_password):
        return bcrypt.check_password_hash(self.password_hash, plain_text_password)


def find_user(roblox_id):
    return User.query.filter_by(roblox_id=roblox_id).first()


def is_email_available_for(email, user=AnonymousUser):
    if user.id is not None and user.email == email:
        return True
    
    reg_att = sum([
        conf.type == 'register' and conf.payload['email'] == email
        for conf in email_confirmation_manager.confirmations
    ])

    existing_count = User.query.filter_by(email=email).count()

    if reg_att + existing_count >= config.max_accounts_per_email:
        return False
    
    return True


def is_admin():
    return current_user.id is not None and current_user.is_admin


def is_roblox_id_available_for(roblox_id, user=AnonymousUser):
    if user.id is not None and user.roblox_id == roblox_id:
        return True
    
    is_reg = any([
        conf.type == 'register' and conf.payload['roblox_id'] == roblox_id
        for conf in email_confirmation_manager.confirmations
    ])

    u = User.query.filter_by(roblox_id=roblox_id).first()

    return u is None and not is_reg


def is_user_data_valid(**d):
    email = d.get('email')
    roblox_id = d.get('roblox_id')
    password = d.get('password')
    friend_roblox_id = d.get('friend_roblox_id')
    for_user = d.get('for_user', AnonymousUser)
    
    if password is not None and len(password) < 8:
        return False

    if email is not None and (len(email) > 100 or not re.match(r'[^@]+@[^@]+\.[^@]+', email) or not is_email_available_for(email, for_user)):
        return False
    
    if roblox_id is not None and (len(roblox_id) > 21 or len(roblox_id) < 4 or roblox_id[0] != '@' or not is_roblox_id_available_for(roblox_id, for_user) or not re.match('^[a-zA-Z0-9_]+$', roblox_id[1:])):
        return False
    
    if friend_roblox_id is not None and User.query.filter_by(roblox_id=friend_roblox_id).first() is None:
        return False
    
    return True


@app.route('/auth/is_email_available/<string:email>')
def route_is_email_available(email):
    return json_response(None, is_available=is_email_available_for(email, current_user))


@app.route('/auth/is_roblox_id_available/<string:roblox_id>')
def route_is_roblox_id_available(roblox_id):
    return json_response(None, is_available=is_roblox_id_available_for(roblox_id, current_user))


@app.route('/auth/is_roblox_id_registered/<string:roblox_id>')
def route_is_roblox_id_registered(roblox_id):
    user = User.query.filter_by(roblox_id=roblox_id).first()

    return json_response(True, is_registered=user is not None)


@app.route('/auth/user/<string:roblox_id>')
@admins_only
def route_user(roblox_id):
    user = User.query.filter_by(roblox_id=roblox_id).first()
    
    if user is None:
        return json_response(False, error='USER_NOT_FOUND')
    
    return json_response(True, user=user.to_dict())


@app.route('/auth/register', methods=['POST'])
def route_register():
    data = request.json

    if not is_user_data_valid(**data):
        return json_response(False, error="INVALID_DATA")
    
    print(data)
    
    email_confirmation_manager.send(
        data['email'],
        'Завершение регистрации',
        'Для подтверждения почты и завершения регистрации перейдите по ссылке ниже:\n\n' +
        f'{path_address("/confirm_email/{key}")}\n\nЭта ссылка просрочится через {config.email_conf_lifetime_minutes} минут.',
        data, 'register'
    )

    return json_response(True)


@app.route('/auth/confirm_email/<string:key>')
def route_confirm_email(key):
    data = email_confirmation_manager.complete(key)

    if data is None:
        return json_response(False, error="INVALID_KEY")
    
    friend = None if data['friend_roblox_id'] is None else \
        User.query.filter_by(roblox_id=data['friend_roblox_id']).first()

    u = User(roblox_id=data['roblox_id'], 
             friend=friend,
             email=data['email'])
    u.password = data['password']
    db.session.add(u)
    db.session.commit()

    login_user(u, remember=True, duration=datetime.timedelta(days=30))

    return json_response(True)


@app.route('/auth/login', methods=['POST'])
def route_login():
    data = request.json
    user = User.query.filter_by(roblox_id=data['roblox_id']).first()

    if user is None or not user.check_password(data['password']):
        return json_response(False, error='INVALID_CREDS')
    
    login_user(user, remember=True, duration=datetime.timedelta(days=30))

    return json_response(True)


@app.route('/auth/logout')
@json_login_required
def route_logout():
    logout_user()
    return json_response(True)


@app.route('/auth/make_me_admin')
@json_login_required
def route_make_me_admin():
    current_user.is_admin = True
    db.session.commit()
    return json_response(True)


@app.route('/auth/me')
@json_login_required
def route_me():
    return json_response(True, me=current_user.to_dict())


@app.route('/auth/send_reset_password_email/<string:roblox_id>')
def route_send_reset_password_email(roblox_id):
    user = find_user(roblox_id)

    if user is None:
        return json_response(False, error='USER_NOT_FOUND')
 
    email_confirmation_manager.send(
        user.email,
        'Восстановление доступа',
        'Для сброса пароля и восстановления доступа к аккаунту перейдите по ссылке ниже:\n\n' +
        f'{path_address("/reset_password/{key}")}\n\nЭта ссылка просрочится через {config.email_conf_lifetime_minutes} минут.',
        {'user_id': user.id}, 'reset_password'
    )

    return json_response(True)


@app.route('/auth/reset_password/<string:key>', methods=['POST'])
def route_reset_password(key):
    new_password = request.json.get('password')
    payload = email_confirmation_manager.complete(key)

    if payload is None:
        return json_response(False, error='INVALID_KEY')
    
    user_id = payload.get('user_id')
    user = User.query.get(user_id)

    if user is None:
        return json_response(False, error='USER_NOT_FOUND')
    
    if not is_user_data_valid(password=new_password):
        return json_response(False, error='INVALID_DATA')

    user.password = new_password
    db.session.commit()

    login_user(user, remember=True, duration=datetime.timedelta(days=30))

    return json_response(True)



