import Form from '../../Components/Form/Form'
import {SimpleInput, CheckboxInput, SelectInput} from '../../Components/Form/Input'
import Page from '../../Components/Page'
import { quickFetch, backURL, combineValidations, quickFetchPostJSON} from '../../utils'
import { useState, useRef } from 'react'


export const robloxIdValidation = {
    required: {
        message : 'Необходимо заполнить!',
        value: true
    },
    minLength: {
        message: 'Недопустимо имя короче 3-х символов!',
        value:4
    },
    maxLength: {
        message: 'Недопустимо имя длиннее 20-и символов!',
        value: 21
    },
    validate: {
        start: (v) => v.length == 0 || v[0] == '@' || 'Необходим формат @username!',
        pattern: (v) => v.slice(1).match(/^[A-Za-z0-9_]*$/) !== null || 'В имени есть недопустимые символы!'
    }
}

const emailValidation = {
    pattern: {
        value: /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/,
        message: 'Недействительный адрес!'
    },
    required: {
        message : 'Необходимо заполнить!',
        value: true
    }
}

const passwordValidation = {
    minLength: {
        value: 8,
        message: 'Не должен быть короче 8 символов!'
    }
}

const passwordRepValidation = {
    validate: {
        correct_rep: (val, other) => {
            return val == other.password || 'Пароли не совпадают!'
        }
    } 
}


export default function Register() {
    const [friendRefEnabled, setFriendRefEnabled] = useState(false)

    const handleSubmit = (data) => {
        console.log(data)

        const toSend = {
            roblox_id: data.roblox_id,
            email: data.email,
            password: data.password,
            friend_roblox_id: friendRefEnabled && data.friend_roblox_id? data.friend_roblox_id : null
        }

        return quickFetchPostJSON('/auth/register', toSend)
        .then(r => {
            if(r.error == 'INVALID_DATA')
                return {muiAlert:'error', value: 'Введены неверные данные!'}
            else if(r.error)
                return {muiAlert:'error', value: 'Произошла непредвиденная ошибка!'}
            return {
                muiAlert:'success', 
                title: 'Успех!', 
                value: 'Вам должно прийти письмо на почту.',
                disableSubmit: true
            }
        })
        .catch(() => {
            return {muiAlert:'error', value: 'Потеряно соединение с сервером!'}
        })

    }

    const checkRobloxIdAvailable = (v) => {
        if(!v) return true
        return quickFetch('/auth/is_roblox_id_available/' + v)
        .then(r => {
            return r.is_available || 'Данный Roblox аккаунт здесь уже зарегистрирован!'
        })
        .catch(() => 'Не удалось проверить доступность!')
    }

    const checkRobloxIdRegistered = (v) => {
        if(!v) return true
        return quickFetch('/auth/user/' + v)
        .then(r => {
            if(r.error == 'USER_NOT_FOUND')
                return 'Этот Roblox аккаунт не зарегистрирован на площадке!'
            else if(r.error)
                throw Error()
            return true
        })
        .catch(() => 'Не удалось проверить наличие профиля на площадке!')
    }

    const checkEmailAvailable = (v) => {
        if(!v) return true
        return quickFetch('/auth/is_email_available/' + v)
        .then(r => {
            return r.is_available || 'Нельзя использовать данный адрес для регистрации!'
        })
        .catch(() => 'Не удалось проверить доступность!')
    }

    return (
        <Page title="Регистрация">
            <Form
                onSubmit={handleSubmit}
                submitButtonLabel="Создать аккаунт"
                hints={[{label: 'Уже есть аккаунт?', url: '/login'}]}
            >
                <SimpleInput 
                    name="roblox_id"
                    placeholder="@my_roblox"
                    label="Ваш Roblox аккаунт"
                    validation={combineValidations(
                        robloxIdValidation,
                        {
                            required: {
                                message : 'Необходимо заполнить!',
                                value: true
                            },
                            validate: {
                                isAvailable: checkRobloxIdAvailable
                            }
                        }
                    )}
                />

                <SimpleInput
                    name="email"
                    placeholder="myemail@mail.com"
                    label="Ваш Email"
                    validation={combineValidations(
                        emailValidation,
                        {
                            validate: {
                                isAvailable: checkEmailAvailable
                            }
                        }
                    )}
                />

                <SimpleInput
                    name="password"
                    type="password"
                    label="Придумайте пароль"
                    validation={passwordValidation}
                />

                <SimpleInput
                    name="password_rep"
                    type="password"
                    label="Повторите пароль"
                    validation={passwordRepValidation}
                />

                <SelectInput
                    label="Откуда вы узнали про нас?"
                    name="about_us"
                    options={[
                        {label: 'Узнали от друга', value:'FRIEND'},
                        {label: 'Другое', value: 'OTHER'}
                    ]}
                    onChange={(v) => {
                        setFriendRefEnabled(v == 'FRIEND')
                    }}
                    validation={{
                        required: {
                            message: 'Необходимо выбрать!',
                            value: true
                        }
                    }}
                />

                {friendRefEnabled && (
                    <div className="w-full">
                        <SimpleInput
                            label="Roblox аккаунт друга"
                            name="friend_roblox_id"
                            placeholder="@friend_roblox"
                            validation={combineValidations(
                                robloxIdValidation,
                                {
                                    required: null,
                                    validate: {
                                        isRegistered: checkRobloxIdRegistered
                                    }
                                }
                            )}
                        />
                        
                        <p>Он может получить от нас бонусы.</p>
                    </div>
                )}
            </Form>

        </Page>
    )

}