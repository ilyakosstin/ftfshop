import { useContext, useEffect, useState } from "react";
import Form from "../Components/Form/Form";
import { RoublePriceInput } from "../Components/Form/Input";
import Page from "../Components/Page";
import { quickFetch, roubleLabel, ftfContext} from "../utils";
import { Dialog, DialogTitle, DialogActions, DialogContent, Alert, AlertTitle, Button} from "@mui/material";



export function DepositAlert() {
    const {updateUserData} = useContext(ftfContext)
    const [amount, setAmount] = useState(null)
    const [open, setOpen] = useState(false)

    useEffect(() => {
        quickFetch('/pay/get_paid_deposit')
        .then(r => {
            if(r.error || r.sum == 0)
                return
            setAmount(r.sum)
            setOpen(true)
            updateUserData()
        })
        .catch(() => {})
    }, [])

    return (
        <Dialog open={open} onClose={() => setOpen(false)}>
            <DialogTitle>Ваша оплата принята!</DialogTitle>
                {amount !== null && (
                    <Alert>
                        <AlertTitle>Успех!</AlertTitle>
                        На ваш аккаунт начислено {roubleLabel(amount, true)}
                    </Alert>
                )}
            <DialogActions>
                <Button variant="contained" onClick={() => setOpen(false)}>Закрыть</Button>
            </DialogActions>
        </Dialog>
    )
    
}


export default function Deposit() {

    const handleSubmit = (data) => {
        return quickFetch('/pay/deposit/' + data.amount.toFixed(2))
        .then(r => {
            if(r.error) {
                return {
                    muiAlert:'error',
                    value:'Неизвестная ошибка!'
                }
            }

            location.replace(r.url)

            return {
                muiAlert: 'info',
                value: 'Перенаправляем вас на сайт оплаты.'
            }
        })
        .catch(() => {
            return {
                muiAlert:'error',
                value: 'Разорвано соединение с сервером!'
            }
        })
    }

    return (
        <Page title="Пополнить баланс">
            <Form
                onSubmit={handleSubmit}
                submitButtonLabel="К оплате"
            >
                <RoublePriceInput
                    label="Сумма в рублях"
                    name="amount"
                    validation={{
                        validate: {
                            minValue: (v) => v >= 20 || "Минимальная сумма зачисления – 20₽"
                        }
                    }}
                />

                <ul className="max-w-full w-[500px]">
                    <li>По нажатию на кнопку ниже будет представлен выбор между оплатой банковской картой и переводом с аккаунта ЮМани.</li>
                    <li className="mt-1">Минимальная сумма зачисления – 20₽.</li>
                </ul>
            </Form>
        </Page>
    )
}