import { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import { quickFetch, roubleLabel, quickFetchPostJSON, ftfContext } from "../../utils";
import Page from "../../Components/Page";
import { AdminOrderList } from "./AllOrders";
import { Link } from "@mui/material";
import Form from "../../Components/Form/Form";
import { RoublePriceInput, SelectInput, NumericInput, TextAreaInput, SimpleInput} from "../../Components/Form/Input";
import {Button} from "@mui/material";
import { CouponList } from "../../Components/Coupon";


function LittleFormWindow({title, children}) {
    
    return (
        <div className="max-w-full w-[350px] bg-gray-200 p-3 rounded-lg">
            {title && <p className="mb-2 text-xl">{title}</p>}
            {children}
        </div>
    )
}

function GiveCouponForm({onCancel, robloxId, updateCoupons}) {
    const [discountType, setDiscountType] = useState('RELATIVE')

    const handleSubmit = (data) => {
        const toSend = {
            roblox_id: robloxId,
            discount_type: data.discount_type,
            discount_value: data.discount_type == 'RELATIVE'? data.relative_discount : data.absolute_discount,
            days: data.days
        }

        return quickFetchPostJSON('/shop/give_coupon', toSend)
        .then(r => {
            if (r.error)
                throw Error()
            updateCoupons()
            return {
                muiSuccess: 'Купон успешно выдан пользователю.',
                alertTitle: true
            }
        })
        .catch(() => {
            return {
                muiError: 'Не удалось выдать купон!',
                alertTitle: true
            }
        })
    }

    return (
        <LittleFormWindow title="Выдать купон">
            <Form
                submitButtonLabel="Выдать"
                onSubmit={handleSubmit}
                additionalButtons={[
                    <Button variant="outlined" onClick={onCancel}>Отмена</Button>
                ]}
                defaultValues={{discount_type: discountType}}
            >
                <NumericInput
                    name="days"
                    label="Срок действия в днях"
                    validation={{
                        min: {
                            value: 1,
                            message: 'Минимум 1 день'
                        }
                    }}
                />
                <SelectInput
                    name="discount_type"
                    label="Скидка"
                    options={[
                        {label: 'Относительная (%)', value: 'RELATIVE'},
                        {label: 'Абсолютная (₽)', value: 'ABSOLUTE'}
                    ]}
                    disableEmpty={true}
                    onChange={setDiscountType}
                />
                {discountType == 'RELATIVE' && (
                    <NumericInput
                        validation={{
                            min: {
                                value: 1,
                                message: 'Минимум 1%'
                            },
                            max: {
                                value: 100,
                                message: 'Максимум 100%'
                            }
                        }}
                        isFloat={false}
                        allowNegative={false}
                        label="Размер скидки (%)"
                        name="relative_discount"
                    />
                )}
                {discountType == 'ABSOLUTE' && (
                    <RoublePriceInput
                        label="Размер скидки (₽)"
                        name="absolute_discount"
                    />
                )}
            </Form>
        </LittleFormWindow>
    )
}

function ChangeBalanceForm({onCancel, robloxId, updateUser}) {

    const handleSubmit = (data) => {
        const toSend = {
            roblox_id: robloxId,
            amount: data.amount
        }

        return quickFetchPostJSON('/pay/give_money', toSend)
        .then(r => {
            if (r.error)
                throw Error()
            updateUser()
            return {
                muiSuccess: 'Баланс успешно пополнен.',
                alertTitle: true
            }
        })
        .catch(() => {
            return {
                muiError: 'Не удалось пополнить счет.',
                alertTitle: true
            }
        })
    }

    return (
        <LittleFormWindow title="Пополнить баланс">
            <Form
                submitButtonLabel="Пополнить"
                onSubmit={handleSubmit}
                additionalButtons={[
                    <Button variant="outlined" onClick={onCancel}>Отмена</Button>
                ]}
            >
                <RoublePriceInput
                    label="Сумма в рублях"
                    name="amount"
                />
            </Form>
        </LittleFormWindow>
    )
}

function EmailForm({onCancel, email}) {

    const handleSubmit = (data) => {
        const toSend = {...data, email}
        return quickFetchPostJSON('/email/send', toSend)
        .then(r => {
            if(r.error)
                throw Error()
            return {
                muiSuccess: 'Письмо отправлено!',
                alertTitle: true
            }
        })
        .catch(() => {
            return {
                muiError: 'Не удалось отправить письмо.',
                alertTitle: true
            }
        })
    }

    return (
        <LittleFormWindow title="Отправить письмо">
            <Form
                submitButtonLabel="Отправить"
                onSubmit={handleSubmit}
                additionalButtons={[
                    <Button variant="outlined" onClick={onCancel}>Отмена</Button>
                ]}
            >
                <SimpleInput
                    name="subject"
                    label="Заголовок"
                />
                <TextAreaInput
                    name="body"
                    label="Текст"
                    validation={{
                        required: {
                            value: true,
                            message: 'Нужно заполнить!'
                        }
                    }}
                />
            </Form>
        </LittleFormWindow>
    )
}


export default function User() {
    const {updateUserData, currentUser} = useContext(ftfContext)
    const {robloxId} = useParams()
    const [user, setUser] = useState(null)
    const [coupons, setCoupons] = useState(null)
    const [error, setError] = useState(null)
    const [giveCouponFormShown, toggleGiveCouponForm] = useState(false)
    const [changeBalanceFormShown, toggleChangeBalanceForm] = useState(false)
    const [emailFormShown, toggleEmailForm] = useState(false)
    const [couponsShown, toggleCoupons] = useState(false)
    const [ordersShown, toggleOrders] = useState(false)

    const loadUser = () => {
        return quickFetch('/auth/user/' + robloxId)
        .then(r => {
            if (r.error)
                setError(r.error)
            else
                setUser(r.user)
        })
        .catch(() => setError('CATCH'))
    }

    const loadCoupons = () => {
        return quickFetch('/shop/user_coupons/' + robloxId)
        .then(r => {
            if (r.error)
                throw Error()
            setCoupons(r.coupons)
        })
        .catch(() => setCoupons([]))
    }

    useEffect(() => {
        loadUser()
    }, [])


    if (!user && !error)
        return <>Загрузка.</>
    else if(error == 'USER_NOT_FOUND')
        return <>Пользователь не был найден.</>
    else if (error)
        return <>Ошибка.</>

    return (
        <Page documentTitle={robloxId}>
            <p className="text-2xl font-semibold">{robloxId}</p>
            <p className="text-xl mt-1">{user.email}</p>
            <p className="text-xl mt-1">Баланс: {roubleLabel(user.balance)}</p>
            {user.is_admin && <p>Админ</p>}

            <ul className="mt-3">
                {!changeBalanceFormShown && (
                    <li>
                        <Link component="button" onClick={() => toggleChangeBalanceForm(true)}>Пополнить баланс</Link>
                    </li>
                )}
                {!giveCouponFormShown && (
                    <li>
                        <Link component="button" onClick={() => toggleGiveCouponForm(true)}>Выдать купон</Link>
                    </li>
                )}
                {!emailFormShown && (
                    <li>
                        <Link component="button" onClick={() => toggleEmailForm(true)}>Написать письмо</Link>
                    </li>   
                )}
                {!couponsShown && (
                    <li>
                        <Link
                            component="button"
                            onClick={() => {
                                if (!coupons)
                                    loadCoupons()
                                toggleCoupons(true)
                            }}
                        >
                            Показать купоны
                        </Link>
                    </li>   
                )}
                {!ordersShown && (
                    <li>
                        <Link component="button" onClick={() => toggleOrders(true)}>Показать заказы</Link>
                    </li>   
                )}
            </ul>

            {changeBalanceFormShown && (
                <div className="mt-3">
                    <ChangeBalanceForm
                        onCancel={() => toggleChangeBalanceForm(false)}
                        robloxId={user.roblox_id}
                        updateUser={() => {
                            if(user.id == currentUser.id)
                                updateUserData()
                            loadUser()
                        }}
                    />
                </div>
            )}

            {giveCouponFormShown && (
                <div className="mt-3">
                    <GiveCouponForm 
                        onCancel={() => toggleGiveCouponForm(false)}
                        robloxId={user.roblox_id}
                        updateCoupons={loadCoupons}
                    />
                </div>
            )}

            {emailFormShown && (
                <div className="mt-3">
                    <EmailForm
                        onCancel={() => toggleEmailForm(false)}
                        email={user.email}
                    />
                </div>
            )}

            {couponsShown && (
                <div className="mt-3">
                    <h1 className="text-xl">Купоны ({coupons? coupons.length : '?'})</h1>
                    <div>
                        <Link component="button" onClick={() => toggleCoupons(false)}>Скрыть</Link>
                    </div>
                    <ul className="flex flex-col gap-2">
                        {coupons && <CouponList coupons={coupons}/>}
                        {!coupons && <p>Загрузка...</p>}
                    </ul>
                </div>
            )}

            {ordersShown && (
                <div className="mt-3">
                    <h1 className="text-xl">Заказы</h1>
                    <div>
                        <Link component="button" onClick={() => toggleOrders(false)}>Скрыть</Link>
                    </div>
                    <AdminOrderList
                        userId={user.id}
                    />
                </div>
            )}

        </Page>
    )

}



