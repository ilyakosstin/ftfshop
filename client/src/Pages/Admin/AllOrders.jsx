import Page from "../../Components/Page"
import {useState, useEffect, useContext} from 'react'
import QuickActionsButton from "../../Components/QuickActionsButton"
import { Link, Dialog, DialogTitle, DialogActions, DialogContent, Button} from "@mui/material"
import { quickFetch, getLocalizedDateTimeLabel, nItemsLabel, ftfContext} from "../../utils"
import { FTFCompactGridItem } from "../../Components/FTF/FTFGridItem"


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


function OrderTable({showUser, actionsFactory}) {
    const [inspectData, setInspectData] = useState(null)
    const [orders, setOrders] = useState(null)
    const [error, setError] = useState(null)

    const loadOrders = () => {
        quickFetch('/shop/get_orders')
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
        <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[600px]">
                <tbody>
                    <tr>
                        <th className="text-left">ID</th>
                        {showUser && <th className="text-left">Заказчик</th>}
                        <th className="text-left">Дата и время</th>
                        <th className="text-left">Предметы</th>
                        <th className="text-left">Статус</th>
                        <th className="text-left"></th>
                    </tr>
                    {orders.map((ord, i) => (
                        <tr key={i} className="border-t-2 border-gray-300">
                            <td>{ord.id}</td>
                            {showUser && (
                                <td>
                                    <Link href={`/user/${ord.made_by.roblox_id}`}>
                                        {ord.made_by.roblox_id}
                                    </Link>
                                </td>
                            )}
                            <td>{getLocalizedDateTimeLabel(new Date(ord.made_at))}</td>
                            <td>
                                <Link component="button" onClick={() => handleInspect(i)}>
                                    {nItemsLabel(ord.items.length, 'позиция', 'позиции', 'позиций')}
                                </Link>
                            </td>
                            <td>
                                {ord.status == 'PAID' && <>Оплачен</>}
                                {ord.status == 'BOOKED' && (
                                    <>Забронирован до {getLocalizedDateTimeLabel(new Date(ord.latest_pay_datetime), false)}</>
                                )}
                                {ord.status == 'EXPIRED' && <>Просрочен</>}
                                {ord.status == 'SHIPPED' && <>Доставлен</>}
                            </td>
                            <td>
                                {actionsFactory(ord, loadOrders).length > 0 && (
                                    <QuickActionsButton actions={actionsFactory(ord, loadOrders)}/>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {inspectData && (
                <OrderItemsInspector
                    orderItems={inspectData.orderItems}
                    open={inspectData.open}
                    onClose={() => setInspectData({...inspectData, open: false})}
                />
            )}
        </div>
    )
}


function AdminOrderTable({}) {

    const actionsFactory = (order, reload) => {

        if (order.status == 'PAID') {
            return [
                {
                    label: 'Заказ доставлен',
                    action: () => {
                        quickFetch('/shop/ship_order/' + order.id)
                        .then(r => {
                            if(r.error)
                                throw Error()
                            reload()
                        })
                        .catch(() => alert('Ошибка!'))
                    }
                }
            ]
        }
        
        return []
    }

    return (
        <OrderTable
            showUser={true}
            actionsFactory={actionsFactory}
        />
    )
}


export default function AllOrders() {
    return (
        <Page title="Все заказы">
            <AdminOrderTable/>
        </Page>
    )
}