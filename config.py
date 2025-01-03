
user_files_folder = 'user_files'
email_conf_lifetime_minutes = 5
max_accounts_per_email = 10
secret_key = 'HEYY'
host = '0.0.0.0'
book_pay_per_day = 1
items_pagination_size = 16

dev = 0

if dev:
    email_confirmation = True
    port = 80
    ssl = False
else:
    email_confirmation = True
    port = 443
    ssl = True

email_sender = "mrkostinilya@gmail.com"
email_app_pw = "ogql qywh ialc sfpk"
react_app_folder = "client"

#ilya
#yoomoney_token = "4100118633515143.1627D68B27A4F61683D6553FC9166AE7822D418FD50913A69ED4E83349FF24B5EE2C9B5D739797C50CDE0BDD6454090CA695670C06C246AA23DF036F09C183FC3CFFECB78BFB3DC6E5CD620BA3EE10D171C7A1BD049B7572541A6902A336D5697D647E9BFBE64A6310DAA430760C773963D7A05E23244C7D05EE8032214C0BD0"
#yoomoney_account_id = "4100118633515143"

#nikita
yoomoney_token = '4100116113288777.A003204B7C23CC8A5F979AB203884193C3ADB2CBC20617F43B620650FCA7486A473AF79766EB305E9A472FC4E85DAE0C542E825D2C81852F9AE9653642F4EA19A1A8C4A5E81736F678E2F80981A53AB61D62EF412E22025FD7EAC99B7C7764B395B52DEFE78D9D1762FD0F4BBB71A3B4313A239CCBBEF6FEB8140354E04DDBA7'
yoomoney_account_id = '4100116113288777'

icon_baking = {
    "version": 1,
    "icon_height": 150,
    "shadow_k": 3,
    "shadow_color": (0, 0, 0),
    "combo_overlay_x": 90,
    "combo_overlay_y": 110,
    "baked_dir": "user_files/baked"
}