import {  Button, IconButton, Link, Alert, AlertTitle } from "@mui/material";
import { RawCounter, RadioGroupInput, Counter, InputWrapper, SelectInput} from "../Components/Form/Input";
import { FTFItemIcon } from "../Components/FTF/FTFGridItem";
import { useContext, useState, useEffect, useRef } from "react";
import { ftfContext, quickFetchPostJSON, getItemIdentifier, quickFetch, getLocalizedDateLabel, getBookPrice, roundFloat, BOOK_PAY_PER_DAY, applyCoupon} from "../utils";
import { roubleLabel } from "../utils";
import Page from "../Components/Page";
import Form, {FormAlert} from "../Components/Form/Form";
import Coupon, {CrossedBookPrice, CrossedBuyPrice, CrossedPrice, CrossedTotalPrice} from "../Components/Coupon";
import { useFormContext, useController } from "react-hook-form";


function getCartItemErrorLabel(itemType, error) {
    if (error.type == 'NOT_ENOUGH') {
        if(itemType == 'FTF_COMBO' && error.max > 0)
            return `Можно собрать лишь ${error.max} таких наборов!`
        if (itemType == 'FTF_COMBO' && error.max == 0)
            return `Не получится собрать ни одного такого набора!`

        if (itemType != 'FTF_COMBO' && error.max > 0)
            return `Сейчас у нас есть лишь ${error.max} шт.!`
        if (itemType != 'FTF_COMBO' && error.max == 0)
            return `Сейчас у нас нет ни одной шт.!`
    }
    else if(error.type == 'NOT_FOUND') {
        return 'Товар не найден!'
    }
    return 'Неизвестная ошибка!'
}

function ShoppingCartItem({item, count, errors}) {
    const {inspectItem, shoppingCart} = useContext(ftfContext)
    const error = errors[0]

    return (
        <div className="w-full min-w-[375px] p-2 grid grid-cols-[auto_1fr_auto] gap-y-1 gap-x-3 bg-gray-200/75 rounded-xl mt-2">
            <div className="h-[90px] w-[90px] row-span-2">
                <FTFItemIcon item={item}/>
            </div>
            <div className="col-span-2 self-end flex items-center gap-1 justify-between">
                <Link component="button" noWrap={true} fontSize={20} sx={{color:'black'}} onClick={() => inspectItem(item)}>{item.name}</Link>
                <span className="text-2xl font-semibold text-right pr-2 self-end">{roubleLabel(item.price)}</span>
            </div>
            <div className="mt-1">
                {!error && (
                    <span>{item.num_available} шт. в наличии</span>
                )}
                {error && (
                    <span className="text-red-500">
                        {getCartItemErrorLabel(item.shop_type, error)}
                    </span>
                )}
            </div>
            <div>
                <RawCounter 
                    value={count}
                    clearButton={true}
                    onChange={(v) => shoppingCart.update(item, v)}
                />
            </div>
        </div>
    )
}

function ShoppingCartItems({errors}) {
    const {shoppingCart} = useContext(ftfContext)

    return (
        <ul className="w-full overflow-x-auto">
            {shoppingCart.items.map((cartItem, i) => (
                <li key={cartItem.item.shop_type + cartItem.item.id} className="w-full">
                    <ShoppingCartItem 
                        item={cartItem.item}
                        count={cartItem.count}
                        errors={errors.filter(err => err.item_identifier == getItemIdentifier(cartItem.item))}
                    />
                </li>
            ))}
            {shoppingCart.items.length == 0 && <span className="text-lg">Пусто.</span>}
        </ul>
    )
}

function CouponRadioPicker({ name, label, coupons, onChange }) {
    const { control } = useFormContext()
    const {field} = useController({
        name, control,
        defaultValue: null
    })

    const handleChange = (newValue) => {
        if(onChange)
            onChange(newValue)
        field.onChange(newValue)
    }

    return (
        <InputWrapper name={name} label={label}>
            <div>
                <ul className="flex flex-col gap-2 w-full max-h-[350px] overflow-y-auto">
                    {coupons.map((coupon, i) => (
                        <li key={i} className="w-full">
                            <Coupon
                                coupon={coupon}
                                checked={field.value == coupon.id}
                                onClick={() => handleChange(coupon.id)}
                            />
                        </li>
                    ))}
                </ul>

                {field.value && (
                    <div>
                        <Link component="button" onClick={() => handleChange(null)}>Отменить выбор</Link>
                    </div>
                )}
            </div>


        </InputWrapper>
    )

}



export default function ShoppingCart({}) {
    const {shoppingCart, updateUserData} = useContext(ftfContext)
    const [orderResult, setOrderResult] = useState(null)
    const [payFormOpen, setPayFormOpen] = useState(false)
    const [coupons, setCoupons] = useState(null)

    const [orderType, setOrderType] = useState('BUY')
    const [couponId, setCouponId] = useState(null)
    const [bookDays, setBookDays] = useState(7)

    useEffect(() => {
        if(!payFormOpen)
            return

        quickFetch('/shop/my_coupons')
        .then(r => {
            if(r.success)
                setCoupons(r.coupons)
        })
        
    }, [payFormOpen])


    const handleOrder = (data) => {
        const toSend = {
            items: shoppingCart.items.map(cartItem => {
                return {
                    item_identifier: getItemIdentifier(cartItem.item),
                    count: cartItem.count
                }
            }),
            ...data
        }

        return quickFetchPostJSON('/shop/order', toSend)
        .then((r) => {
            setOrderResult(r)

            if (r.error == 'CATCH')
                return {muiAlert: 'error', title: 'Ошибка!', value: 'Оборвано соединение с сервером!'}
            else if(r.error == 'HAS_ITEM_ERRORS')
                return {muiAlert: 'error', title: 'Ошибка!', value: 'Есть проблемы с некоторыми из позиций заказа!'}
            else if(r.error == 'INSUFFICIENT_BALANCE') {
                return {
                    muiAlert: 'error',
                    title: 'Ошибка!',
                    value: (
                        <>
                            <p>На Вашем аккаунте недостаточно средств!</p>
                            <Link href="/deposit">Пополнить счет</Link>
                        </>
                    )
                }
            }
            else if(r.error == 'EMPTY_ORDER')
                return {muiAlert: 'error', title: 'Ошибка!', value: 'Заказ пуст!'}
            else if(r.error == 'INVALID_COUPON')
                return {muiAlert: 'error', title: 'Ошибка!', value: 'Невозможно выбрать этот купон!'}  
            else if(!r.success)
                return {muiAlert: 'error', title: 'Ошибка!', value: 'Неизвестная ошибка!'}

            shoppingCart.clear()
            updateUserData()

            return {
                muiAlert:'success',
                disableSubmit: true,
                value: 'Успех!'
            }
        })
        .catch(() => setOrderResult({error: 'CATCH'}))
    }

    const appliedCoupon = coupons? coupons.find(c => c.id === couponId) : null

    if (orderResult && orderResult.success) {
        return (
            <Page title="Корзина">
                <FormAlert result={{
                    muiAlert:'success',
                    title: 'Успех!',
                    value: (<>
                        <p>Вы успешно сделали разместили свой заказ. На адрес Вашей электронной почты придёт чек.</p>
                        <Link href="/my_orders">Ваши заказы</Link>
                    </>)
                }}/>
            </Page>
        )
    }

    return (
        <Page title="Корзина">
            {!shoppingCart.isLoading && (
                <>
                    <ShoppingCartItems 
                        errors={orderResult && orderResult.item_errors? orderResult.item_errors : []}
                    />
                    {!payFormOpen && (
                        <p className="text-xl mt-3">
                            <CrossedBuyPrice
                                orderPrice={shoppingCart.getPrice()}
                            />
                        </p>
                    )}
                </>
            )}

            {shoppingCart.isLoading && <span>Загрузка...</span>}

            {shoppingCart.items.length > 0 && (
            <div className="mt-4">
                {!payFormOpen && (
                    <Button
                        variant="contained"
                        onClick={() => setPayFormOpen(true)}
                    >
                        Перейти к оплате
                    </Button>
                )}
                {payFormOpen && (
                    <Form
                        submitButtonLabel="Оплатить"
                        onSubmit={handleOrder}
                        defaultValues={{
                            'order_type': orderType,
                            'book_days': 7
                        }}
                    >
                        <RadioGroupInput
                            name="order_type"
                            options={[
                                {value: 'BUY', label: 'Оплатить заказ сейчас'},
                                {value: 'BOOK', label: 'Забронировать все товары в заказе'}
                            ]}
                            onChange={setOrderType}
                        />

                        {orderType == 'BOOK' && (
                            <>
                                {/*<Counter 
                                    name="book_days"
                                    label="Длительность бронирования в днях"
                                    minValue={1}
                                    maxValue={30}
                                    onChange={setBookDays}
                                />*/}
                                <div>

                                <SelectInput
                                    name="book_days"
                                    label="Длительность бронирования"
                                    options={[
                                        {label: 'Неделя', value: 7},
                                        {label: 'Две недели', value: 14},
                                        {label: 'Месяц', value: 30}
                                    ]}
                                    disableEmpty={true}
                                    onChange={setBookDays}
                                />

                                </div>

                                <p>
                                    Бронь будет действовать до <b>{getLocalizedDateLabel(new Date(new Date().getTime() + bookDays * 24 * 60 * 60 * 1000))}</b>
                                </p>
                                <p className="max-w-[450px]">
                                    Можно забронировать все товары в заказе на указанное количество дней.
                                    Каждый день бронирования стоит <b>{roundFloat(BOOK_PAY_PER_DAY, 2)}%</b> от стоимости заказа после применения купона.
                                </p>

                            </>
                        )}

                        {coupons !== null && coupons.length > 0 && (
                            <CouponRadioPicker
                                coupons={coupons}
                                label="Выберите купон"
                                name="coupon_id"
                                onChange={setCouponId}
                            />
                        )}

                        <div>
                            <p className="text-2xl">
                                {orderType == 'BUY' && (
                                    <CrossedBuyPrice
                                        coupon={appliedCoupon}
                                        orderPrice={shoppingCart.getPrice()}
                                    />
                                )}
                                {orderType == 'BOOK' && (
                                    <CrossedTotalPrice
                                        coupon={appliedCoupon}
                                        orderPrice={shoppingCart.getPrice()}
                                        bookDays={bookDays}
                                    />
                                )}
                            </p>

                            {orderType == 'BOOK' && (
                                <p>
                                    <CrossedBuyPrice
                                        coupon={appliedCoupon}
                                        orderPrice={shoppingCart.getPrice()}
                                    />
                                </p>
                            )}
                            
                            {orderType == 'BOOK' && (
                                <p>
                                    <CrossedBookPrice 
                                        coupon={appliedCoupon}
                                        orderPrice={shoppingCart.getPrice()}
                                        bookDays={bookDays}
                                    />
                                </p>
                            )}
                        </div>
                        
                        
                    </Form>
                )}
            </div>
            )}

        </Page>
    )
}