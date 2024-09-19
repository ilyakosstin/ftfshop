from ftfshop import db, bcrypt, app, login_manager, json_response, json_login_required, admins_only
from flask import request, abort
import datetime
from flask_login import login_user, UserMixin, current_user, login_required, logout_user, AnonymousUserMixin
from ftfshop.fs import save_file
from sqlalchemy.orm import backref
from ftfshop.auth import is_admin, User
from ftfshop.utils import format_datetime_locale, build_multiline, n_items_label, pad_every_line, now_utc
from ftfshop.email import send_email
import math
import config

order_item_order = db.Table('order_item_order',
    db.Column('order_item_id', db.Integer(), db.ForeignKey('order_item.id')),
    db.Column('order_id', db.Integer(), db.ForeignKey('order.id'))                           
)

ftf_combo_ftf_combo_item = db.Table('ftf_combo_ftf_combo_item',
    db.Column('ftf_combo_id', db.Integer(), db.ForeignKey('ftf_combo.id')),
    db.Column('ftf_combo_item_id', db.Integer(), db.ForeignKey('ftf_combo_item.id'))
)


class ftfUnit(db.Model):
    SHOP_TYPE = 'FTF_UNIT'

    id = db.Column(db.Integer(), primary_key=True)
    name = db.Column(db.String(50))
    theme = db.Column(db.String(30))
    rarity = db.Column(db.String(30))
    type = db.Column(db.String(20))
    price = db.Column(db.Float(2))
    amount_stored = db.Column(db.Integer(), default=0)
    icon_file_id = db.Column(db.Integer(), db.ForeignKey('file.id'))
    icon_file = db.relationship('File')

    def get_ftf_set(self):
        return self.ftf_set_1 or self.ftf_set_2

    def num_available(self):
        return self.amount_stored - get_num_ordered(self)

    def to_dict(self, preview=False):
        d = {
            'id': self.id,
            'shop_type': self.SHOP_TYPE,
            'icon_file': self.icon_file.to_dict()
        }

        if not preview:
            d = {
                **d,
                'type': self.type,
                'name': self.name,
                'theme': self.theme,
                'rarity': self.rarity,
                'price': self.price,
                'num_available': self.num_available(),
                'amount_stored': self.amount_stored
            }

        return d
    
    def get_price(self):
        return self.price
    
    def satisfies_theme(self, theme):
        return self.theme == theme
    
    def satisfies_rarity(self, rarity):
        return self.rarity == rarity
    
    def search_score(self, query):
        return 1 if query in self.name.lower() else 0

    def __str__(self):
        return f'{self.name} ({self.price} руб.)'

    def __repr__(self):
        return f'{self.SHOP_TYPE}_{self.id}'

    def delete(self):
        self.icon_file.delete()
        db.session.delete(self)
        db.session.commit()


class ftfSet(db.Model):
    SHOP_TYPE = 'FTF_SET'

    id = db.Column(db.Integer(), primary_key=True)
    name = db.Column(db.String(50))
    theme = db.Column(db.String(30))
    rarity = db.Column(db.String(30))
    amount_stored = db.Column(db.Integer(), default=0)
    hammer_unit_id = db.Column(db.Integer(), db.ForeignKey('ftf_unit.id'), nullable=False)
    gem_unit_id = db.Column(db.Integer(), db.ForeignKey('ftf_unit.id'), nullable=False)

    hammer_unit = db.relationship('ftfUnit', 
                                  backref=backref('ftf_set_1', uselist=False), 
                                  foreign_keys=[hammer_unit_id])
    
    gem_unit = db.relationship('ftfUnit', 
                               backref=backref('ftf_set_2', uselist=False),
                               foreign_keys=[gem_unit_id])

    def num_available(self):
        return self.amount_stored - get_num_ordered(self)

    def get_price(self):
        return self.hammer_unit.price + self.gem_unit.price
    
    def contains_ftf_unit(self, ftf_unit):
        return self.hammer_unit == ftf_unit or self.gem_unit == ftf_unit

    def to_dict(self, preview=False):
        d = {
            'id': self.id,
            'shop_type': self.SHOP_TYPE,
            'name': self.name,
            'hammer_unit': self.hammer_unit.to_dict(preview=preview),
            'gem_unit': self.gem_unit.to_dict(preview=preview),
        }

        if not preview:
            d = {
                **d,
                'theme': self.theme,
                'rarity': self.rarity,
                'price': self.get_price(),
                'num_available': self.num_available(),
                'amount_stored': self.amount_stored
            }

        return d
    
    def satisfies_theme(self, theme):
        return self.theme == theme
    
    def satisfies_rarity(self, rarity):
        return self.rarity == rarity
    
    def search_score(self, query):
        return 1 if query in self.name.lower() else 0

    def __str__(self):
        return build_multiline([
            f'{self.name} ({self.get_price()} руб.)',
            pad_every_line(str(self.hammer_unit), '  '),
            pad_every_line(str(self.gem_unit), '  ')
        ])

    def __repr__(self):
        return f'{self.SHOP_TYPE}_{self.id}'


class ftfComboItem(db.Model):
    id = db.Column(db.Integer(), primary_key=True)
    count = db.Column(db.Integer())
    ftf_combo_id = db.Column(db.Integer(), db.ForeignKey('ftf_combo.id'))

    ftf_set_id = db.Column(db.Integer(), db.ForeignKey('ftf_set.id'))
    ftf_unit_id = db.Column(db.Integer(), db.ForeignKey('ftf_unit.id'))

    ftf_set = db.relationship('ftfSet', backref=backref('comboitem1', cascade="all, delete"))
    ftf_unit = db.relationship('ftfUnit', backref=backref('comboitem1', cascade="all, delete"))

    def get_item(self):
        return self.ftf_unit or self.ftf_set

    def to_dict(self, preview=False):
        return {
            'count': self.count,
            'item': self.get_item().to_dict(preview=preview)
        }

    def get_price(self):
        return self.count * self.get_item().get_price()

    def __str__(self):
        return str(self.get_item())


class ftfCombo(db.Model):
    SHOP_TYPE = 'FTF_COMBO'

    id = db.Column(db.Integer(), primary_key=True)
    name = db.Column(db.String(50))
    price = db.Column(db.Float(2))
    items = db.relationship('ftfComboItem', secondary=ftf_combo_ftf_combo_item, cascade="all, delete")

    def to_dict(self, preview=False):
        items_to_send = self.items[:3] if preview else self.items

        d = {
            'id': self.id,
            'shop_type': self.SHOP_TYPE,
            'name': self.name,
            'price': self.price,
            'items': [
                item_wrapper.to_dict(preview=preview) for item_wrapper in items_to_send
            ],
            'num_available': self.num_available()
        }

        if preview:
            d = {
                **d,
                'saving': sum(item_wrapper.get_price() for item_wrapper in self.items) - self.price,
                'num_items': sum(item_wrapper.count for item_wrapper in self.items)
            }

        return d

    def satisfies_theme(self, theme):
        return any(item.get_item().satisfies_theme(theme) for item in self.items)
    
    def satisfies_rarity(self, rarity):
        return any(item.get_item().satisfies_rarity(rarity) for item in self.items)
    
    def search_score(self, query):
        children_scores = [item.get_item().search_score(query) for item in self.items]
        my_score = query in self.name.lower()
        return max(my_score, *children_scores)

    def contains_rarity(self, rarity):
        return any([item_wrapper.get_item().rarity == rarity for item_wrapper in self.items])

    def add_item(self, item, count=1, commit=True):
        ftf_set = item if type(item) == ftfSet else None
        ftf_unit = item if type(item) == ftfUnit else None
        item_wrapper = ftfComboItem(ftf_set=ftf_set, ftf_unit=ftf_unit, count=count)
        self.items.append(item_wrapper)

        if commit:
            db.session.commit()

    def add_form_items(self, form_items):
        for item_w in form_items:
            item = ftfSet.query.get(item_w['id']) if item_w['type'] == 'FTF_SET' else ftfUnit.query.get(item_w['id'])
            self.add_item(item, item_w['count'], commit=False)

        db.session.commit()

    def get_price(self):
        return self.price
    
    def count_item(self, item):
        count = 0
        for item_wrapper in self.items:
            if item_wrapper.get_item() == item:
                count += item_wrapper.count
        return count

    def num_available(self, reserved_table=None):
        v = None
        reserved_table = reserved_table or {}
        
        for item_wrapper in self.items:
            item = item_wrapper.get_item()
            num_available = item.num_available() - reserved_table.get(repr(item), 0)
            repeats = num_available // item_wrapper.count
            if v is None or repeats < v:
                v = repeats
        
        return v

    def get_total_number_of_items(self):
        return sum([item.count for item in self.items])

    def __repr__(self):
        return f'{self.SHOP_TYPE}_{self.id}'

    def __str__(self):
        return build_multiline([
            f'{self.name} ({self.price} руб, {n_items_label(self.get_total_number_of_items(), "предмет", "предмета", "предметов")})',
            *[pad_every_line(str(item), '  ') for item in self.items]
        ])


class OrderItem(db.Model):
    id = db.Column(db.Integer(), primary_key=True)
    count = db.Column(db.Integer(), default=1)

    ftf_unit_id = db.Column(db.Integer(), db.ForeignKey('ftf_unit.id'))
    ftf_unit = db.relationship('ftfUnit')

    ftf_set_id = db.Column(db.Integer(), db.ForeignKey('ftf_set.id'))
    ftf_set = db.relationship('ftfSet')

    ftf_combo_id = db.Column(db.Integer(), db.ForeignKey('ftf_combo.id'))
    ftf_combo = db.relationship('ftfCombo')
        
    def get_item(self):
        return self.ftf_unit or self.ftf_set or self.ftf_combo

    def to_dict(self):
        return {
            'id': self.id,
            'count': self.count,
            'item': self.get_item().to_dict(),
            'price': self.get_price()
        }

    def get_price(self):
        return self.get_item().get_price() * self.count

    def __str__(self):
        return str(self.get_item())


class Order(db.Model):
    id = db.Column(db.Integer(), primary_key=True)
    made_at = db.Column(db.DateTime(), default=lambda: datetime.datetime.now(datetime.timezone.utc))
    book_days = db.Column(db.Integer(), default=0)
    coupon_id = db.Column(db.Integer(), db.ForeignKey('coupon.id'))
    made_by_id = db.Column(db.Integer(), db.ForeignKey('user.id'), nullable=False)
    status = db.Column(db.String(50)) # BOOKED, PAID, SHIPPED, EXPIRED
    coupon = db.relationship('Coupon', backref=backref('order', uselist=False))
    made_by = db.relationship('User', backref='orders')
    items = db.relationship('OrderItem', secondary=order_item_order, backref='orders')

    def to_dict(self):
        return {
            'id': self.id,
            'made_at': self.made_at,
            'made_by': self.made_by.to_dict(),
            'status': self.status,
            'sum': sum([i.get_price() for i in self.items]),
            'items': [
                i.to_dict() for i in self.items
            ],
            'raw_price': self.get_price(raw=True),
            'price': self.get_price(raw=False),
            'latest_pay_date': self.get_latest_pay_date(),
            'book_days': self.book_days,
            'coupon': None if self.coupon is None else self.coupon.to_dict()
        }

    def add_item(self, commit=True, count=1, **kwargs):
        order = OrderItem(count=count, **kwargs)
        db.session.add(order)
        self.items.append(order)
        
        if commit:
            db.session.commit()

    def get_price(self, raw=False):
        raw_price = 0
        for item in self.items:
            raw_price += item.count * item.get_item().get_price()

        if raw or self.coupon is None:
            return raw_price

        return self.coupon.apply_discount(raw_price)
    
    def get_latest_pay_date(self):
        if self.book_days == 0:
            return None
        return self.made_at.date() + datetime.timedelta(days=self.book_days)

    def is_expired(self):
        return self.status == 'EXPIRED' or self.status == 'BOOKED' and \
            now_utc().date() > self.made_at.date() + datetime.timedelta(days=self.book_days)

    def __str__(self):
        return build_multiline([
            f'Заказ #{str(self.id).zfill(4)}',
            f'Размещен {format_datetime_locale(self.made_at)}',

            '',
            f'{n_items_label(len(self.items), "позиция", "позиции", "позиций")}:',
            *[f'{i}. {item}' for i, item in enumerate(self.items, 1)],

            '',
            f'Общая сумма заказа: {self.get_price()} руб.'

            '',
            
            None if self.book_days == 0 else 'Заказ успешно забронирован',
            None if self.book_days == 0 else f'Оплата ожидается до {format_datetime_locale(self.get_latest_pay_date())}',
            None if self.book_days == 0 else f'Предметы будут доставлены только после оплаты!',

            None if self.book_days > 0 else 'Заказ успешно оплачен',
            None if self.book_days > 0 else 'Предметы будут доставлены в течение дня, письмо о доставке придет вам на почту.',
        ])


class Coupon(db.Model):
    id = db.Column(db.Integer(), primary_key=True)
    owner_id = db.Column(db.Integer(), db.ForeignKey('user.id'))
    expire_date = db.Column(db.Date())
    absolute_discount = db.Column(db.Float(2))
    relative_discount = db.Column(db.Float(2))
    owner = db.relationship('User', backref='coupons')

    def __init__(self, days=None, **kwargs):
        expire_date = None if days is None else now_utc().date() + datetime.timedelta(days=days)
        super().__init__(expire_date=expire_date, **kwargs)

    def to_dict(self):
        return {
            'id': self.id,
            'expire_date': self.expire_date,
            'absolute_discount': self.absolute_discount,
            'relative_discount': self.relative_discount
        }
    
    def apply_discount(self, price):
        if self.absolute_discount is not None:
            return round(max(0, price - self.absolute_discount), 2)
        elif self.relative_discount is not None:
            return round(max(0, price * (100 - self.relative_discount) / 100), 2)
        return price
    
    def is_used(self):
        return self.order is not None
    
    def is_expired(self):
        return self.expire_date is not None and now_utc().date() > self.expire_date
    
    def is_valid_to_use(self, user):
        return not self.is_used() and not self.is_expired() and user == self.owner


def item_type_str_to_model(type_str):
    return {
        'FTF_UNIT': ftfUnit,
        'FTF_SET': ftfSet,
        'FTF_COMBO': ftfCombo
    }.get(type_str)


def get_shop_item(type_str, id):
    model_type = item_type_str_to_model(type_str)
    return None if model_type is None else model_type.query.get(id)


def get_shop_item_by_identifier(identifier):
    idx = identifier.rfind('_')
    if idx == -1:
        return None
    return get_shop_item(identifier[:idx], int(identifier[idx + 1:]))


def update_orders_expiration():
    orders = Order.query.all()

    for o in orders:
        if o.status != 'BOOKED':
            continue

        if o.is_expired():
            o.status = 'EXPIRED'
        
    db.session.commit()


def get_num_ordered(item):
    update_orders_expiration()

    orders = Order.query.filter((Order.status == 'BOOKED') | (Order.status == 'PAID')).all()
    count = 0

    for o in orders:
        for order_item in o.items:
            item_ = order_item.get_item()
            
            if item_ == item:
                count += order_item.count
            elif type(item_) == ftfCombo:
                count += order_item.count * item_.count_item(item)

    return count


def get_book_price(order_price, book_days):
    return round(order_price * (100 + book_days * config.book_pay_per_day) / 100, 2)


@app.route('/shop/get_ftf_units')
def route_get_ftf_units():
    without_set_parent = request.args.get('without_set_parent', False)
    type_ = request.args.get('type', None)

    ftf_units = ftfUnit.query.all()

    if without_set_parent:
        ftf_units = [u for u in ftf_units if u.get_ftf_set() is None]

    if type_ is not None:
        ftf_units = [u for u in ftf_units if u.type == type_]

    return [u.to_dict() for u in ftf_units]


@app.route('/shop/get_ftf_sets')
def route_get_ftf_sets():
    return [
        s.to_dict() for s in ftfSet.query.all()
    ]


@app.route('/shop/get_ftf_items')
def route_get_shop_items():
    return {
        'ftf_units': [u.to_dict() for u in ftfUnit.query.all()],
        'ftf_sets': [s.to_dict() for s in ftfSet.query.all()],
        'ftf_combos': [c.to_dict() for c in ftfCombo.query.all()]
    }


@app.route('/shop/items')
def route_items():
    page = int(request.args.get('page', 0))
    shop_type = request.args.get('type', 'ALL').upper()
    theme = request.args.get('theme', 'ALL').upper()
    rarity = request.args.get('rarity', 'ALL').upper()
    search_query = request.args.get('query', '').lower()

    need_type = lambda x: shop_type == 'ALL' or x == shop_type

    items = []

    if need_type('FTF_COMBO'):
        items += ftfCombo.query.all()

    if need_type('FTF_SET'):
        items += ftfSet.query.all()

    if need_type('FTF_UNIT'):
        items += ftfUnit.query.all()

    result = []

    for item in items:
        if theme != 'ALL' and not item.satisfies_theme(theme):
            continue
        if rarity != 'ALL' and not item.satisfies_rarity(rarity):
            continue
        if item.search_score(search_query) != 1:
            continue

        result.append(item)

    result = result[page * config.items_pagination_size:(page + 1) * config.items_pagination_size]
    result_dict = []

    for item in result:
        if type(item) == ftfCombo:
            result_dict.append(item.to_dict(preview=True))
        else:
            result_dict.append(item.to_dict())

    return json_response(True, items=result_dict)


@app.route('/shop/ftf_combo/<int:id>')
def route_ftf_combo(id):
    ftf_combo = ftfCombo.query.get(id)

    if not ftf_combo:
        return json_response(False, error='NOT_FOUND')

    return json_response(True, ftf_combo=ftf_combo.to_dict())



@app.route('/shop/create_ftf_unit', methods=['POST'])
@admins_only
def route_create_ftf_unit():
    try:
        name = request.form.get('name', '')[:50]
        icon = request.files.get('icon')
        type_ = request.form.get('type', 'HAMMER')
        theme = request.form.get('theme', 'DEFAULT')
        rarity = request.form.get('rarity', 'COMMON')
        price = round(float(request.form.get('price')), 2)
        amount_stored = int(request.form.get('amount_stored'))
    except Exception as ex:
        print(ex)
        return json_response(False, error="INVALID_DATA")

    icon_file = save_file(icon)
    ftf_unit = ftfUnit(name=name, theme=theme, type=type_, icon_file=icon_file,
                       rarity=rarity, price=price, amount_stored=amount_stored)

    db.session.add(ftf_unit)
    db.session.commit()

    return json_response(True)


@app.route('/shop/edit_ftf_unit/<int:id>', methods=['POST'])
@admins_only
def route_edit_ftf_unit(id):
    try:
        name = request.form.get('name', '')[:50]
        icon = request.files.get('icon')
        price = round(float(request.form.get('price')), 2)
        amount_stored_delta = int(request.form.get('amount_stored_delta'))
    except Exception as ex:
        print(ex)
        return json_response(False, error="INVALID_DATA")
    
    ftf_unit = ftfUnit.query.get(id)

    if ftf_unit is None:
        return json_response(False, error="NOT_FOUND")
    
    ftf_unit.name = name
    ftf_unit.price = price
    ftf_unit.amount_stored = max(0, ftf_unit.amount_stored + amount_stored_delta)

    if icon is not None:
        ftf_unit.icon_file.delete()
        ftf_unit.icon_file = save_file(icon)
    
    db.session.commit()

    return json_response(True)


@app.route('/shop/delete_ftf_unit/<int:id>')
@admins_only
def route_delete_ftf_unit(id):
    ftf_unit = ftfUnit.query.get(id)

    if ftf_unit is None:
        return json_response(False, error="NOT_FOUND")
    
    if ftf_unit.get_ftf_set() is not None:
        return json_response(False, error="SET_PREVENTS_DELETION")
    
    ftf_unit.delete()

    return json_response(True)


@app.route('/shop/create_ftf_set', methods=['POST'])
@admins_only
def route_create_ftf_set():
    name = request.json.get('name', '')
    rarity = request.json.get('rarity', 'COMMON')
    theme = request.json.get('theme', 'DEFAULT')
    amount_stored = request.json.get('amount_stored', 0)
    hammer_unit_id = request.json.get('hammer_unit_id', -1)
    gem_unit_id = request.json.get('gem_unit_id', -1)

    hammer_unit = ftfUnit.query.get(hammer_unit_id)
    gem_unit = ftfUnit.query.get(gem_unit_id)

    if hammer_unit is None or hammer_unit.get_ftf_set() is not None or gem_unit is None or gem_unit.get_ftf_set() is not None:
        return json_response(False, error="INVALID_DATA")
    
    ftf_set = ftfSet(name=name, theme=theme, rarity=rarity, 
                     amount_stored=amount_stored, hammer_unit=hammer_unit, gem_unit=gem_unit)

    db.session.add(ftf_set)
    db.session.commit()

    return json_response(True)


@app.route('/shop/edit_ftf_set/<int:id>', methods=['POST'])
@admins_only
def route_edit_ftf_set(id):
    name = request.json.get('name', '')
    amount_stored_delta = request.json.get('amount_stored_delta', 0)

    ftf_set = ftfSet.query.get(id)

    if ftf_set is None:
        return json_response(False, error="NOT_FOUND")
    
    ftf_set.name = name
    ftf_set.amount_stored = max(0, ftf_set.amount_stored + amount_stored_delta)

    db.session.commit()

    return json_response(True)


@app.route('/shop/delete_ftf_set/<int:id>')
@admins_only
def route_delete_ftf_set(id):
    ftf_set = ftfSet.query.get(id)

    if ftf_set is None:
        return json_response(False, error="NOT_FOUND")
    
    db.session.delete(ftf_set)
    db.session.commit()

    return json_response(True)


@app.route('/shop/create_ftf_combo', methods=['POST'])
@admins_only
def route_create_ftf_combo():
    name = request.json.get('name', '')
    price = round(request.json.get('price', 0), 2)
    items = request.json.get('items', [])

    if len(items) == 0:
        return json_response(False, error="INVALID_DATA")
    
    combo = ftfCombo(name=name, price=price)
    db.session.add(combo)
    db.session.commit()

    combo.add_form_items(items)

    return json_response(True)


@app.route('/shop/edit_ftf_combo/<int:id>', methods=['POST'])
@admins_only
def route_edit_ftf_combo(id):
    name = request.json.get('name', '')
    price = round(request.json.get('price', 0), 2)
    items = request.json.get('items', [])
    
    ftf_combo = ftfCombo.query.get(id)

    if ftf_combo is None:
        return json_response(False, error="NOT_FOUND")

    if len(items) == 0:
        return json_response(False, error="INVALID_DATA")
    
    ftf_combo.name = name
    ftf_combo.price = price
    ftf_combo.items = []
    ftf_combo.add_form_items(items)

    db.session.commit()

    return json_response(True)


@app.route('/shop/delete_ftf_combo/<int:id>')
@admins_only
def route_delete_ftf_combo(id):
    ftf_combo = ftfCombo.query.get(id)

    if ftf_combo is None:
        return json_response(False, error="NOT_FOUND")
    
    db.session.delete(ftf_combo)
    db.session.commit()

    return json_response(True)


def search_for_errors(items):
    used_table = {}
    errors = []

    items = [item for item in items if type(item) != ftfCombo] + \
        [item for item in items if type(item) == ftfCombo]

    for (item, count, idf) in items:
        if item is None:
            errors.append({
                'item_identifier': idf,
                'type': 'NOT_FOUND'
            })
            continue
            
        num_available = 0

        if type(item) == ftfCombo:
            num_available = item.num_available(reserved_table=used_table)
        elif type(item) in [ftfUnit, ftfSet]:
            num_available = item.num_available()
        else:
            errors.append({
                'item_identifier': idf,
                'type': 'UNKNOWN_TYPE'
            })
            continue

        if count > num_available:
            errors.append({
                'item_identifier': idf,
                'type': 'NOT_ENOUGH',
                'max': num_available
            })
        
        final_count = min(num_available, count)

        if type(item) == ftfCombo:
            for item_ in item.items:
                label = repr(item_.get_item())
                used_table[label] = used_table.get(label, 0) + item_.count * final_count
        else:
            used_table[final_count] = final_count
    
    return errors


def find_order_price(items):
    total_price = 0

    for (item, count, _) in items:
        total_price += item.get_price() * count
    
    return total_price


@app.route('/shop/order', methods=['POST'])
@json_login_required
def route_order():
    order_type = request.json.get('order_type', 'BUY')
    coupon_id = request.json.get('coupon_id')
    book_days = 0 if order_type == 'BUY' else request.json.get('book_days', 1)
    items = request.json.get('items')
    order_items = [
        (
            get_shop_item_by_identifier(item['item_identifier']),
            item['count'],
            item['item_identifier']
        )
        for item in items
    ]

    errors = search_for_errors(order_items)

    if len(errors) > 0:
        return json_response(False, error='HAS_ITEM_ERRORS', item_errors=errors)
    
    if len(order_items) == 0:
        return json_response(False, error='EMPTY_ORDER')
    
    order_price = find_order_price(order_items)
    coupon = None

    if coupon_id is not None:
        coupon = Coupon.query.get(coupon_id)
        if coupon is None or not coupon.is_valid_to_use(current_user):
            return json_response(False, error='INVALID_COUPON')

    to_pay = get_book_price(order_price, book_days) if order_type == 'BOOK' else order_price
    to_pay = to_pay if coupon is None else coupon.apply_discount(to_pay)

    if current_user.balance < to_pay:
        return json_response(False, error='INSUFFICIENT_BALANCE')
    
    order = Order(
        made_by=current_user,
        status='PAID' if order_type == 'BUY' else 'BOOKED',
        book_days=book_days,
        coupon=coupon
    )

    for (item, count, _) in order_items:
        lbl = item.SHOP_TYPE.lower()
        order.add_item(**{lbl: item}, count=count, commit=False)
    
    current_user.balance -= to_pay

    db.session.add(order)
    db.session.commit()

    #send_email(
    #    current_user.email,
    #    subject="Заказ успешно оформлен",
    #    content=str(order)
    #)

    return json_response(True)


@app.route('/shop/pay_order/<int:order_id>')
@json_login_required
def route_pay_order(order_id):
    order = Order.query.get(order_id)

    if not order:
        return json_response(False, error='ORDER_NOT_FOUND')
    elif order.made_by != current_user:
        return json_response(False, error='NO_AUTHORITY')
    elif order.status != 'BOOKED':
        return json_response(False, error='ORDER_IS_NOT_BOOKED')
    
    to_pay = order.get_price(raw=False)

    if current_user.balance < to_pay:
        return json_response(False, error='INSUFFICIENT_BALANCE')

    current_user.balance -= to_pay
    order.status = 'PAID'

    db.session.commit()

    return json_response(True)


@app.route('/shop/get_item/<string:type>/<int:id>')
def route_get_item(type, id):
    item = get_shop_item(type, id)
    return json_response(False, error="NOT_FOUND") if item is None else json_response(True, item=item.to_dict())


@app.route('/shop/orders')
@admins_only
def route_orders():
    user_id = request.args.get('user_id')

    if user_id is not None:
        orders = Order.query.filter_by(made_by_id=user_id).order_by(Order.id.desc()).all()
    else:
        orders = Order.query.order_by(Order.id.desc()).all()

    return json_response(True, orders=[o.to_dict() for o in orders])


@app.route('/shop/my_orders')
@json_login_required
def route_my_orders():
    orders = Order.query.filter_by(made_by_id=current_user.id).order_by(Order.id.desc()).all()
    return json_response(True, orders=[o.to_dict() for o in orders])


@app.route('/shop/ship_order/<int:id>')
@admins_only
def route_ship_order(id):
    order = Order.query.get(id)

    if order is None:
        return json_response(False, error='NOT_FOUND')
    
    if order.status != 'PAID':
        return json_response(False, error='INVALID_CURRENT_STATUS')

    for order_item in order.items:
        item = order_item.get_item()
        count = order_item.count

        if type(item) == ftfCombo:
            for combo_item in item.items:
                item_ = combo_item.get_item()
                count_ = combo_item.count
                item_.amount_stored = max(0, item_.amount_stored - count_ * count)
        else:
            item.amount_stored = max(0, item.amount_stored - count)
    
    order.status = 'SHIPPED'

    send_email(
        order.made_by.email,
        subject="Заказ доставлен!",
        content=build_multiline([
            str(order),
            '',
            f'Заказ был доставлен {format_datetime_locale(now_utc())}'
        ])
    )

    db.session.commit()

    return json_response(True)


@app.route('/shop/my_coupons')
@json_login_required
def route_my_coupons():
    return json_response(True, coupons=[
        coupon.to_dict() for coupon in Coupon.query.filter_by(owner_id=current_user.id).order_by(Coupon.expire_date.asc()).all()
        if coupon.is_valid_to_use(current_user)
    ])


@app.route('/shop/user_coupons/<string:roblox_id>')
@admins_only
def route_user_coupons(roblox_id):
    user = User.query.filter_by(roblox_id=roblox_id).first()

    if user is None:
        return json_response(False, error='USER_NOT_FOUND')
    
    coupons = Coupon.query.filter_by(owner_id=user.id).order_by(Coupon.expire_date.asc()).all()

    return json_response(True, coupons=[c.to_dict() for c in coupons if c.is_valid_to_use(user)])


@app.route('/shop/gimme_coupon/<float:absolute_discount>/<float:relative_discount>/<int:days>')
@json_login_required
def route_gimme_coupon(absolute_discount, relative_discount, days):
    coupon = Coupon(absolute_discount=None if not absolute_discount else absolute_discount,
                    relative_discount=None if not relative_discount else relative_discount,
                    days=None if not days else days,
                    owner_id=current_user.id)
    
    db.session.add(coupon)
    db.session.commit()

    return json_response(True)


@app.route('/shop/give_coupon', methods=['POST'])
@admins_only
def route_give_coupon():
    roblox_id = request.json.get('roblox_id')
    discount_type = request.json.get('discount_type', 'ABSOLUTE')
    discount_value = request.json.get('discount_value', 0)
    days = request.json.get('days', 1)

    user = User.query.filter_by(roblox_id=roblox_id).first()

    if user is None:
        return json_response(False, error='USER_NOT_FOUND')
    
    coupon = None

    if discount_type == 'RELATIVE' and int(discount_value) == discount_value and 1 <= discount_value <= 100:
        coupon = Coupon(days=days, owner_id=user.id, relative_discount=discount_value)
    elif discount_type == 'ABSOLUTE' and discount_value >= 0:
        coupon = Coupon(days=days, owner_id=user.id, absolute_discount=round(discount_value, 2))
    else:
        return json_response(False, error='INVALID_DATA')

    db.session.add(coupon)
    db.session.commit()

    return json_response(True)


