import Form from '../../Components/Form/Form'
import {SimpleInput} from '../../Components/Form/Input'
import Page from '../../Components/Page'
import { quickFetch, quickFetchPostJSON} from '../../utils'
import { robloxIdValidation } from './Register'

export default function Login() {
    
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

    return (
        <Page title="Вход">
            <Form 
                submitButtonLabel="Войти"
                onSubmit={handleSubmit}
                hints={[
                    {label:'Забыли пароль?', action: () => {}},
                    {label:'Нет аккаунта?', url: '/register'}
                ]}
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