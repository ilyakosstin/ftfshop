from PIL import Image, ImageFilter
import numpy as np
from config import icon_baking
from ftfshop import app, site_dir
from ftfshop.shop import get_shop_item
from ftfshop.utils import itemsel
from flask import send_file
import os

BAKED_DIR = os.path.join(site_dir, icon_baking["baked_dir"])


if not os.path.exists(BAKED_DIR):
    os.mkdir(BAKED_DIR)


def make_shadow(original, shadow_color=(0, 0, 0), k=0):
    img = np.array(original)
    mask = img[:, :, 3] > 0
    img[mask] = (*shadow_color, 255)
    img[~mask] = (*shadow_color, 0)
    img = Image.fromarray(img)
    img = img.filter(ImageFilter.GaussianBlur(k))
    return img


def attach_shadow(img, **kwargs):
    shadow = make_shadow(img, **kwargs)
    result = Image.new('RGBA', img.size)
    result.paste(shadow, (0, 0), shadow)
    result.paste(img, (0, 0), img)
    return result


def resize_icon(img, target_height=icon_baking["icon_height"]):
    new_width = int(img.width * target_height / img.height)
    return img.resize((new_width, target_height))


def shadow_icon(img):
    return attach_shadow(img, k=icon_baking["shadow_k"], shadow_color=icon_baking["shadow_color"])


def bake_unit_icon(unit):
    return shadow_icon(resize_icon(unit))


def bake_set_icon(hammer, gem, k=1.8):
    hammer_baked = bake_unit_icon(hammer)
    gem_size = int(min(hammer_baked.width, hammer_baked.height) // k)
    gem_resized = gem.resize((gem_size, gem_size))
    gem_sh = shadow_icon(gem_resized)
    padding_x = hammer_baked.width - gem_size
    padding_y = hammer_baked.height - gem_size
    hammer_baked.paste(gem_sh, (padding_x, padding_y), gem_sh)
    return hammer_baked


def bake_combo_icon(baked):
    each_height = int((icon_baking["icon_height"] + (len(baked) - 1) * icon_baking["combo_overlay_y"]) / len(baked))
    baked_res = [resize_icon(b, target_height=each_height) for b in baked]
    total_width = sum(b.width for b in baked_res) - icon_baking["combo_overlay_x"] * (len(baked_res) - 1)
    result = Image.new('RGBA', (total_width, icon_baking["icon_height"]), (0, 0, 0, 0))
    
    x, y = 0, 0

    for b in baked_res:
        result.paste(b, (x, y), b)
        x = x + b.width - icon_baking["combo_overlay_x"]
        y = y + b.height - icon_baking["combo_overlay_y"]

    return result


def clear_baked(type, id):
    files = os.listdir(BAKED_DIR)
    selector = itemsel(type, id)
    for f in files:
        if selector in f:
            os.remove(os.path.join(BAKED_DIR, f))


def make_current_path(type, id):
    return os.path.join(BAKED_DIR, f'{itemsel(type, id)}_v{icon_baking["version"]}.png')


def get_baked_icon(item):

    if item.SHOP_TYPE == 'FTF_UNIT':
        img = Image.open(item.icon_file.path).convert('RGBA')
        return bake_unit_icon(img)
    elif item.SHOP_TYPE == 'FTF_SET':
        hammer = Image.open(item.hammer_unit.icon_file.path)
        gem = Image.open(item.gem_unit.icon_file.path).convert('RGBA')
        return bake_set_icon(hammer, gem)
    elif item.SHOP_TYPE == 'FTF_COMBO':
        baked = [get_baked_icon(item_w.get_item()) for item_w in item.items[:3]]
        return bake_combo_icon(baked)
    else:
        return None


def bake_icon_for(type, id):
    clear_baked(type, id)
    path = make_current_path(type, id)
    item = get_shop_item(type, id)
    icon = get_baked_icon(item)
    icon.save(path)


@app.route('/baked_icon/<string:type>/<int:id>')
def route_baked_icon(type, id):
    type = type.upper()
    path = make_current_path(type, id)

    if not os.path.exists(path):
        bake_icon_for(type, id)
    
    return send_file(path)

