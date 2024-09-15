import {useState, useEffect, useContext} from 'react'
import { Link, Dialog, DialogTitle, DialogActions, DialogContent, Button} from "@mui/material"
import { getLocalizedDateTimeLabel, getLocalizedDateLabel, nItemsLabel, ftfContext, couponDiscountLabel} from "../utils"
import { FTFCompactGridItem } from "../Components/FTF/FTFGridItem"
import { CrossedBookPrice, CrossedBuyPrice } from "../Components/Coupon"


function OrderItemsInspector({open, orderItems, onClose}) {
    const {inspectItem} = useContext(ftfContext)

    return (
        <Dialog open={open} onClose={onClose}>
            <DialogTitle>Предметы заказа</DialogTitle>
            <DialogContent>
                <div className="grid gap-1 w-[500px] max-w-full" style={{gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))'}}>
                    {orderItems.map((orderItem, idx) => (
                        <FTFCompactGridItem 
                            key={idx}
                            item={orderItem.item}
                            count={orderItem.count}
                            onClick={() => inspectItem(orderItem.item)}
                        />
                    ))}
                </div>
                {orderItems.length == 0 && <span>Пусто.</span>}
            </DialogContent>
            <DialogActions>
                <Button variant="contained" onClick={onClose}>Закрыть</Button>
            </DialogActions>
        </Dialog>
    )

}


function StatusLabel({status}) {
    if (status == "BOOKED")
        return <span className="text-orange-600">Забронирован</span>
    else if(status == "PAID")
        return <span className="text-orange-600">Оплачен</span>
    else if(status == "SHIPPED")
        return <span className="text-green-600">Доставлен</span>
    else if(status == "EXPIRED")
        return <span className="text-red-600">Просрочен</span>
    return <span>Неизвестный статус</span>
}


function OrderItem({order, showUser, actions, onInspect}) {

    return (
        <div className="rounded-xl p-3 bg-gray-200 grid grid-cols-[1fr_auto] grid-rows-[auto_1fr] gap-y-1 max-w-[500px]">
            <div className="flex gap-3 text-xl col-span-2">
                <span className="font-semibold">Заказ #{order.id}</span>
                –
                <Link
                    component="button"
                    onClick={onInspect}
                    sx={{color:'black'}}
                >
                    {nItemsLabel(order.items.length, 'позиция', 'позиции', 'позиций')}
                </Link>
            </div>
            <div className="flex flex-col gap-0.25">
                <p>{getLocalizedDateTimeLabel(new Date(order.made_at))}</p>
                {showUser && (
                    <p>{order.made_by.roblox_id} ({order.made_by.email})</p>
                )}
                {order.coupon && (
                    <p>
                        Купон: {couponDiscountLabel(order.coupon)}
                    </p>
                )}
                <p>
                    <CrossedBuyPrice
                        orderPrice={order.raw_price}
                        coupon={order.coupon}
                    />
                </p>

                {order.book_days > 0 && (
                    <p>
                        Забронирован до {getLocalizedDateLabel(new Date(order.latest_pay_date))}
                    </p>
                )}

                <p className="text-lg"><StatusLabel status={order.status}/></p>
            </div>
            <div className="justify-self-end self-end">
                <ul className="flex flex-col gap-1">
                    {actions.map((btn, i) => (
                        <li key={i}>
                            {btn}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    )

}


export default function OrderList({ordersLoader, showUser, actionsFactory}) {
    const [inspectData, setInspectData] = useState(null)
    const [orders, setOrders] = useState(null)
    const [error, setError] = useState(null)

    const loadOrders = () => {
        return Promise.resolve(ordersLoader())
        .then(r => {
            if(r.error)
                setError(r.error)
            else
                setOrders(r.orders)
        })
        .catch(() => setError('CATCH'))
    }

    const handleInspect = (orderIdx) => {
        setInspectData({
            open: true,
            orderItems: orders[orderIdx].items
        })
    }
    
    useEffect(() => {
        loadOrders()
    }, [])

    if (!orders && !error)
        return <>Загрузка</>
    else if (error)
        return <>Ошибка загрузки.</>

    return (
        <>
            <ul className="w-full flex flex-col gap-2">
                {orders.map((ord, i) => (
                    <li className="w-full" key={i}>
                        <OrderItem
                            order={ord}
                            showUser={showUser}
                            onInspect={() => handleInspect(i)}
                            actions={actionsFactory(ord, loadOrders)}
                        />
                    </li>
                ))}
                {orders.length == 0 && <p className="text-lg">Пусто.</p>}
            </ul>

            {inspectData && (
                <OrderItemsInspector
                    orderItems={inspectData.orderItems}
                    open={inspectData.open}
                    onClose={() => setInspectData({...inspectData, open: false})}
                />
            )}
        </>

    )

}

