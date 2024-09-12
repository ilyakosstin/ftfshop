import {  Button, IconButton, Link, Alert, AlertTitle } from "@mui/material";
import { RawCounter } from "../Components/Form/Input";
import { FTFItemIcon } from "../Components/FTF/FTFGridItem";
import { useContext, useState, useEffect } from "react";
import { ftfContext, quickFetchPostJSON, getItemIdentifier } from "../utils";
import { roubleLabel } from "../utils";
import Page from "../Components/Page";
import Form from "../Components/Form/Form";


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


export default function ShoppingCart({}) {
    const {shoppingCart} = useContext(ftfContext)
    const [orderResult, setOrderResult] = useState(null)

    const handleOrder = () => {
        const toSend = {
            items: shoppingCart.items.map(cartItem => {
                return {
                    type: cartItem.item.shop_type,
                    id: cartItem.item.id,
                    count: cartItem.count
                }
            })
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
            else if(!r.success)
                return {muiAlert: 'error', title: 'Ошибка!', value: 'Неизвестная ошибка!'}

            shoppingCart.clear()

            return {
                muiAlert:'success',
                title:'Успех!',
                disableSubmit: true,
                value: (
                    <>
                        <p>Заказ успешно оформлен. Вам на электронную почту
                        должно прийти письмо с чеком.</p>
                        <Link href="#">Перейти к Вашим заказам</Link>
                    </>
                )
            }
        })
        .catch(() => setOrderResult({error: 'CATCH'}))
    }

    return (
        <Page title="Корзина">
            {(!orderResult || !orderResult.success) && !shoppingCart.isLoading && (
                <>
                    <ShoppingCartItems 
                        errors={orderResult && orderResult.item_errors? orderResult.item_errors : []}
                    />
                    {shoppingCart.items.length > 0 && (
                        <p className="text-xl mt-3">Общая сумма заказа: <span className="font-semibold text-2xl">{roubleLabel(shoppingCart.getPrice())}</span></p>
                    )}
                </>
            )}

            {shoppingCart.isLoading && <span>Загрузка...</span>}
            <Form
                submitButtonLabel="Оформить заказ"
                onSubmit={handleOrder}
            ></Form>

        </Page>
    )
}