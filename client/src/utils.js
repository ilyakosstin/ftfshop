import {createContext} from 'react'

export const ftfContext = createContext({})
const dev = 0
export const BACKEND = dev? 'http://localhost' : 'https://ftfshop.ru'
export const BOOK_PAY_PER_DAY = 1 // percents

export const passwordValidation = {
    minLength: {
        value: 8,
        message: 'Не должен быть короче 8 символов!'
    }
}

export const passwordRepValidation = {
    validate: {
        correct_rep: (val, other) => {
            return val == other.password || 'Пароли не совпадают!'
        }
    }
}

export const itemRarityTypes = {
    'COMMON': {singular: 'Ширпотреб', plural: 'Ширпотребы', color: '#1c8500'},
    'RARE': {singular: 'Редкий', plural: 'Редкие', color: '#02c9c9'},
    'EPIC': {singular: 'Эпический', plural: 'Эпические', color: '#ff00e4'},
    'LEGENDARY': {singular: 'Легендарный', plural: 'Легендарные', color: '#d1b92a'}
}

export const itemThemeTypes = {
    'STANDARD': {singular: 'Обычный', plural: 'Обычные', color: 'black'},
    'HALLOWEEN': {singular: 'Хэллоуинский', plural: 'Хеллоуинские', color: 'orange'},
    'CHRISTMAS': {singular: 'Рождественский', plural: 'Рождественские', color:'#53c7e0'},
    'SPECIAL': {singular: 'Особый', plural: 'Особые', color: 'red' }
}

export function findInputError(errors, name) {
    const filtered = Object.keys(errors)
        .filter(key => key == name)
        .reduce((cur, key) => {
            cur.error = errors[key]
            return cur
        }, {})
    return filtered
}

export function getFileExtension(file) {
    return file.name.split('.').pop().toLowerCase()
}

export function blobToBase64(blob) {
    return new Promise((resolve) => {
        const reader = new FileReader()
        reader.readAsDataURL(blob); 
        reader.onloadend = function() {
            resolve(reader.result)
        }
    })
}

export function humanFileSize(bytes, si=false, dp=1) {
    const thresh = si ? 1000 : 1024;
  
    if (Math.abs(bytes) < thresh) {
      return bytes + 'B';
    }
  
    const units = si 
      ? ['kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'] 
      : ['KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'];
    let u = -1;
    const r = 10**dp;
  
    do {
      bytes /= thresh;
      ++u;
    } while (Math.round(Math.abs(bytes) * r) / r >= thresh && u < units.length - 1);
  
    return bytes.toFixed(dp) + units[u];
}

export function dataURLtoFile(dataurl, filename) {
    var arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1],
    bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
    while(n--){
    u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, {type:mime});
}

export function imageToBase64(img) {
    return cropImage(img, 0, 0, img.width, img.height)
}

export const isFormInvalid = (err) => {
    return Object.keys(err).length > 0
}

export function isIterable(obj) {
    if (obj == null) {
      return false
    }
    return typeof obj[Symbol.iterator] === 'function'
}

export const trimMultilineText = (s) => {
    return s.replace(/^(\n|\ )+|(\n|\ )+$/g, '')
}

export function formatTime(dt) {
    return String(dt.getHours()).padStart(2, "0") + ':'
        + String(dt.getMinutes()).padStart(2, "0")
}

export function formatDate(dt, year=false) {
    let w = String(dt.getDate()).padStart(2, '0') + '.'
        + String(dt.getMonth() + 1).padStart(2, '0')
    if (year)
        w += '.' + String(dt.getFullYear())
    return w
}

export function areDatesEqual(d1, d2) {
    return d1.getFullYear() == d2.getFullYear()
        && d1.getMonth() == d2.getMonth()
        && d1.getDate() == d2.getDate()
}

export function isToday(datetime) {
    let now = new Date()
    return areDatesEqual(datetime, now)
}

export function isYesterday(datetime) {
    let now = new Date()
    now.setDate(now.getDate() - 1)
    return areDatesEqual(datetime, now)
}

export function thisYear(dt) {
    return dt.getFullYear() == (new Date).getFullYear()
}

export function getLocalizedDateLabel(date) {
    return date.toLocaleString('ru', { month: 'long', day: 'numeric'})
        + (thisYear(date)? '' : ' ' + date.getFullYear())
}


export function getLocalizedDateTimeLabel(datetime, includeTime=true) {
    const date = getLocalizedDateLabel(datetime)

    if (includeTime)
        return date + ' в ' + formatTime(datetime)

    return date
}

export function backURL(path) {
    if(path[0] == '/')
        path = path.slice(1)
    return BACKEND + '/' + path
}

export function fileURL(file_id) {
    return backURL('file/' + file_id)
}


export function wordForm(n, a, b, c) {
    // a -- минуту (1, 21, 31...)
    // b -- минуты (2, 3, 4, 24...)
    // c -- минут (5, 6, 7, ...)

    if (10 <= n && n <= 20)
        return c
    else if(n % 10 == 1)
        return a
    else if(n % 10 <= 4 && n % 10 != 0)
        return b
    else
        return c
}

export function nItemsLabel(n, a, b, c, hideOne) {
    let form = wordForm(n, a, b, c)
    if(n == 1 && hideOne)
        return form
    return n + ' ' + form
}

// hall of fame function
export function quickFetch(url, params) {
    if (params)
        url = url + '?' + Object.keys(params).filter(k => params[k] !== undefined).map(k => `${k}=${params[k]}`).join('&')

    return fetch(backURL(url), {credentials:'include'})
    .then(r => r.json())
}

export const jsonToFormData = (data) => {
    const fd = new FormData()

    Object.keys(data).forEach(k => {
        if (Array.isArray(data[k])) {
            console.log(data[k])
            return
        }
        else if(typeof data[k] === 'boolean')
            fd.append(k, data[k]? 1 : 0)
        else if(typeof data[k] === null)
            return
        else
            fd.append(k, data[k])
    })

    return fd
}

export function quickFetchPostFormData(url, json, fd) {
    fd = fd ?? jsonToFormData(json)

    return fetch(backURL(url), {
        method: 'POST',
        credentials:'include',
        body: fd
    }).then(r => r.json())
}

export function quickFetchPostJSON(url, body) {
    return fetch(backURL(url), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials:'include',
        body: JSON.stringify(body)
    }).then(r => r.json())
}

export function combineValidations(v1, v2) {
    v1 ??= {}
    v2 ??= {}

    const validate = {...v1.validate??{}, ...v2.validate??{}}

    return {
        ...v1,
        ...v2,
        validate
    }
}

export function simpleSearch(query, arr) {
    query = trimMultilineText(query.toLowerCase())
    
    return arr.map((s, i) => s.toLowerCase().search(query) != -1? i : null)
        .filter(idx => idx !== null)
}

export function roubleLabel(x) {
    if (x == Math.round(x))
        return x + '₽'
    return x.toFixed(2) + '₽'
}

export function getFTFComboItemCount(item) {
    return item.items.reduce(((s, item) => s + item.count), 0)
}

export function getFTFComboSumPrice(item) {
    return item.items.reduce(((s, item) => s + item.count * item.item.price), 0)
}

export function getFTFComboProfit(item) {
    return getFTFComboSumPrice(item) - item.price
}

export function areSameItems(i1, i2) {
    return i1.shop_type == i2.shop_type && i1.id == i2.id
}


export function getItemIdentifier(item) {
    return item.shop_type + '_' + item.id
}

export function roundFloat(fl, places=1) {
    return Math.round(fl * Math.pow(10, places)) / Math.pow(10, places)
}

export function applyCoupon(price, coupon) {
    if (!coupon)
        return price

    if (coupon.absolute_discount)
        return roundFloat(Math.max(0, price - coupon.absolute_discount), 2)
    else if(coupon.relative_discount)
        return roundFloat(Math.max(0, price * (100 - coupon.relative_discount) / 100), 2)

    return price
}

export function couponDiscountLabel(coupon) {
    if(coupon.absolute_discount)
        return `Скидка ${roubleLabel(coupon.absolute_discount)}`
    else if(coupon.relative_discount)
        return `Скидка ${coupon.relative_discount}%`
    return 'Скидка ???'
}

export function getBookPrice(orderPrice, bookDays) {
    return roundFloat(orderPrice * bookDays * BOOK_PAY_PER_DAY / 100, 2)
}


export function prepareFormResult(r) {
    if (!r)
        return null

    let alert = r.alert ?? {}

    if (r.value) {
        alert.value = r.value
    }

    if (r.muiAlert) {
        alert.muiType = r.muiAlert
    }
    else if (r.muiError) {
        alert.muiType = 'error'
        alert.value = r.muiError
    }
    else if(r.muiInfo) {
        alert.muiType = 'info'
        alert.value = r.muiInfo
    }
    else if(r.muiSuccess) {
        alert.muiType = 'success'
        alert.value = r.muiSuccess
    }


    if (r.alertTitle === true)
        alert.title = r.muiError? 'Ошибка!' : r.muiSuccess? 'Успех!' : null
    else if (r.alertTitle)
        alert.title = r.alertTitle
    else if(r.title)
        alert.title = r.title
    

    return {
        ...r,
        alert
    }
}

