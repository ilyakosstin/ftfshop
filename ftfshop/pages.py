from ftfshop import app
from ftfshop.fs import send_react_app

@app.route('/register')
@app.route('/login')
@app.route('/confirm_email/<string:key>')
@app.route('/panel')
@app.route('/add_ftf_unit')
@app.route('/add_ftf_combo')
@app.route('/add_ftf_set')
@app.route('/edit_shop_items')
@app.route('/all_orders')
@app.route('/user/<string:roblox_id>')
@app.route('/')
@app.route('/shopping_cart')
@app.route('/deposit')
@app.route('/my_orders')
@app.route('/my_coupons')
@app.route('/support')
@app.route('/reset_password/<string:key>')
def all_render_routes(*args, **kwargs):
    return send_react_app()

