from flask import Flask
from flask_bcrypt import Bcrypt
from flask_login import LoginManager, current_user
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS
from functools import wraps
import config
import os

app = Flask(__name__, static_folder='static')
app.app_context().push()

site_dir = os.getcwd()
site_address = 'https://ftfshop.ru'
json_response = lambda success, **kwargs: \
    kwargs if success is None else {'success': success, **kwargs}
path_address = lambda path: site_address + ('/' if path[0] != '/' else '') + path
db_path = os.path.join(site_dir, 'database.db')


def json_login_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        if current_user.id is None:
            return json_response(False, error='NOT_AUTHORIZED')
        return func(*args, **kwargs)
    return wrapper


def admins_only(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        if current_user.id is None or not current_user.is_admin:
            return json_response(False, error='NO_PERMISSION')
        return func(*args, **kwargs)
    return wrapper


app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}?charset=utf8mb4'
app.config['SECRET_KEY'] = config.secret_key
app.config['MAX_CONTENT_LENGTH'] = 40 * 1024 * 1024
app.config["SESSION_COOKIE_SAMESITE"] = "None"

cors = CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)
db = SQLAlchemy(app)
mirgate = Migrate(app, db)
bcrypt = Bcrypt(app)
login_manager = LoginManager(app)


from ftfshop import utils
from ftfshop import pay
from ftfshop import email
from ftfshop import fs
from ftfshop import auth
from ftfshop import shop
from ftfshop import pages
from ftfshop import icon_baking


db.create_all()

def run():
    ssl_context = None

    if config.ssl:
        ssl_context = ('./ssl/fullchain.pem', './ssl/privkey.pem')

    app.run(
        debug=True,
        port=config.port,
        host=config.host,
        ssl_context=ssl_context
    )


