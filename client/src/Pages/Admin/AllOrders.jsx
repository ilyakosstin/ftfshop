import Page from "../../Components/Page"
import { quickFetch} from "../../utils"
import { MUIAwaitButton } from "../../Components/Form/Form"
import OrderList from "../../Components/OrderList"
import { Button } from "@mui/material"

function AdminOrderList({}) {

    const actionsFactory = (order, reload) => {

        if (order.status == 'PAID') {
            return [
                //<MUIAwaitButton
                //    activeText="Доставить"
                //    activeProps={{variant:'contained'}}
                //    onClick={() => {
                //        return quickFetch('/shop/ship_order/' + order.id)
                //        .then(r => {
                //            if(r.error)
                //                throw Error()
                //            return reload()
                //        })
                //        .catch(() => alert('Ошибка!'))
                //    }}
                ///>
                <Button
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
                >
                    Доставить
                </Button>
            ]
        }
        
        return []
    }

    return (
        <OrderList
            showUser={true}
            actionsFactory={actionsFactory}
            ordersLoader={() => quickFetch('/shop/all_orders')}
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