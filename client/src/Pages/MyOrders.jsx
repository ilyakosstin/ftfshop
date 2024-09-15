import Page from "../Components/Page";
import OrderList from "../Components/OrderList";
import { quickFetch, ftfContext } from "../utils";
import { Button } from "@mui/material";
import { MUIAwaitButton } from "../Components/Form/Form";
import { useContext } from "react";

export default function MyOrders() {
    const {updateUserData} = useContext(ftfContext)

    const actionsFactory = (order, reload) => {
        
        if (order.status == 'BOOKED') {
            return [
                //<Button variant="outlined">Продлить</Button>,
                //<MUIAwaitButton
                //    activeText="Оплатить"
                //    activeProps={{variant:'contained'}}
                //    onClick={() => {
                //        return quickFetch('/shop/pay_order/' + order.id)
                //        .then(r => {
                //            if (r.error == 'INSUFFICIENT_BALANCE') {
                //                alert('Недостаточно средств!')
                //                return
                //            }
                //            else if(r.error)
                //                throw Error()
                //            updateUserData()
                //            reload()
                //        })
                //        .catch(() => alert('Ошибка!'))
                //    }}
                ///>
                <Button 
                    variant="contained"
                    onClick={() => {
                        return quickFetch('/shop/pay_order/' + order.id)
                        .then(r => {
                            if (r.error == 'INSUFFICIENT_BALANCE') {
                                alert('Недостаточно средств!')
                                return
                            }
                            else if(r.error)
                                throw Error()
                            updateUserData()
                            reload()
                        })
                        .catch(() => alert('Ошибка!'))
                    }}
                >
                    Оплатить
                </Button>
            ]
        }

        return []
    }

    return (
        <Page title="Мои заказы">
            <OrderList
                ordersLoader={() => quickFetch('/shop/my_orders')}
                showUser={false}
                actionsFactory={actionsFactory}
            />
        </Page>
    )

}