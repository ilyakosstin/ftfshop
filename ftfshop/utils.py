import locale
import datetime

locale.setlocale(locale.LC_TIME, 'ru_RU.UTF-8')


def itemsel(type, id):
    return f'{type}_{id}'

def build_multiline(lines):
    return '\n'.join([l for l in lines if l is not None])

def format_datetime_locale(datetime):
    return datetime.strftime('%a, %d %b %Y %H:%M')

def word_form(n, a, b, c):
    if 10 <= n and n <= 20:
        return c
    elif n % 10 == 1:
        return a
    elif n % 10 <= 4 and n % 10 != 0:
        return b
    else:
        return c
    
def n_items_label(n, a, b, c):
    return f'{n} {word_form(n, a, b, c)}'

def pad_every_line(text, pad):
    return '\n'.join([pad + l for l in text.split('\n')])

def now_utc():
    return datetime.datetime.now(datetime.timezone.utc)

