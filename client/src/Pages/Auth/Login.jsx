import Form from '../../Components/Form/Form'
import {SimpleInput} from '../../Components/Form/Input'
import Page from '../../Components/Page'
import { quickFetch, quickFetchPostJSON} from '../../utils'
import { robloxIdValidation } from './Register'
import { useRef, useState } from 'react'

export default function Login() {
    const methodsRef = useRef(null)
    const [emailSent, setEmailSent] = useState(false)
    
    const handleSubmit = (data) => {
        return quickFetchPostJSON('/auth/login', data)
        .then(r => {
            if (r.error == 'INVALID_CREDS')
                return {muiAlert:'error', value: 'Неверные данные для входа!'}
            else if (r.error)
                return {muiAlert:'error', value: 'Неизвестная ошибка!'}
            location.replace('/')
            return {
                muiAlert:'success', 
                value: 'Успех',
                disableSubmit: true
            }
        })
        .catch(() => {
            return {muiAlert:'error', value: 'Потеряно соединение с сервером!'}
        })
    }
    
    const handleResetPassword = async () => {
        if(!methodsRef.current)
            return

        if (emailSent) {
            methodsRef.current.setResult({
                muiError: 'Письмо для восстановления доступа уже было отправлено.',
                alertTitle: true
            })
            return
        }

        methodsRef.current.setResult({
            muiInfo: 'Подождите...'
        })

        const robloxId = methodsRef.current.getValues('roblox_id')

        setEmailSent(true)

        quickFetch('/auth/send_reset_password_email/' + robloxId)
        .then(r => {
            if (r.error == 'USER_NOT_FOUND') {
                methodsRef.current.setResult({
                    muiError: 'Такого пользователя не найдено.',
                    alertTitle: true
                })
                setEmailSent(false)
                return
            }
            else if (r.error)
                throw Error()
            
            methodsRef.current.setResult({
                muiSuccess: 'На Вашу электронную почту отправлено письмо для восстановления доступа.',
                alertTitle: true
            })
        })
        .catch(() => {
            methodsRef.current.setResult({
                muiError: 'Не удалось отправить Вам письмо для восстановления доступа.',
                alertTitle: true
            })
            setEmailSent(false)
        })
    }

    return (
        <Page title="Вход">
            <Form 
                submitButtonLabel="Войти"
                onSubmit={handleSubmit}
                hints={[
                    {label:'Забыли пароль?', action: handleResetPassword},
                    {label:'Нет аккаунта?', url: '/register'}
                ]}
                methodsRef={methodsRef}
            >
                <SimpleInput
                    label="Ваш Roblox аккаунт"
                    name="roblox_id"
                    placeholder="@my_roblox"
                    validation={robloxIdValidation}
                />
                <SimpleInput
                    label="Пароль"
                    type="password"
                    name="password"
                    validation={{
                        required: {
                            value: true,
                            message: 'Необходимо заполнить!'
                        }
                    }}
                />
            </Form>
        </Page>
    )

}