import Page from "../../Components/Page"
import { quickFetch} from "../../utils"
import { MUIAwaitButton } from "../../Components/Form/Form"
import OrderList from "../../Components/OrderList"
import { Button } from "@mui/material"

export function AdminOrderList({userId}) {

    const actionsFactory = (order, reload) => {

        if (order.status == 'PAID') {
            return [
                <MUIAwaitButton
                    activeText="Доставить"
                    variant="contained"
                    onClick={() => {
                        return quickFetch('/shop/ship_order/' + order.id)
                        .then(r => {
                            if(r.error)
                                throw Error()
                            return reload()
                        })
                        .catch(() => alert('Ошибка!'))
                    }}
                />
            ]
        }
        
        return []
    }

    return (
        <OrderList
            showUser={userId === undefined}
            actionsFactory={actionsFactory}
            ordersLoader={() => quickFetch('/shop/orders', {user_id: userId})}
        />
    )
}


export default function AllOrders() {
    return (
        <Page title="Все заказы">
            <AdminOrderList/>
        </Page>
    )
}