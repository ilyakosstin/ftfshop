import Form from "../../Components/Form/Form";
import Page from "../../Components/Page";
import { quickFetchPostFormData, itemThemeTypes, itemRarityTypes } from "../../utils";
import { SimpleInput, RoublePriceInput, SelectInput, NumericInput, ItemIconInput } from "../../Components/Form/Input";


export default function AddFTFUnit() {
    const handleSubmit = (data) => {
        return quickFetchPostFormData('/shop/create_ftf_unit', data)
        .then(r => {
            if(r.error == 'INVALID_DATA')
                return {muiAlert:'error', value: 'Введены неверные данные!'}
            else if(r.error)
                return {muiAlert:'error', value: 'Произошла непредвиденная ошибка!'}
            return {
                muiAlert:'success', 
                value: 'Товар успешно создан!'
            }
        })
        .catch(() => {
            return {muiAlert:'error', value: 'Потеряно соединение с сервером!'}
        })
    }

    return (
        <Page title="Создать единичный товар">
            <Form 
                onSubmit={handleSubmit}
                submitButtonLabel="Создать"
                defaultValues={{
                    type: 'HAMMER',
                    rarity: 'COMMON',
                    theme: 'STANDARD'
                }}
            >
                <SimpleInput 
                    label="Имя товара"
                    name="name"
                    placeholder="Имя"
                    validation={{
                        required: {
                            value:true,
                            message: 'Необходимо заполнить!'
                        },
                        maxLength: {
                            value:50,
                            message: 'Превышен лимит в 50 символов!'
                        }
                    }}
                />

                <SelectInput
                    label="Тип"
                    name="type"
                    options={[
                        {label: 'Молот', value: 'HAMMER'},
                        {label: 'Гем', value: 'GEM'}
                    ]}
                    disableEmpty={true}
                />

                <SelectInput
                    label="Тема"
                    name="theme"
                    options={Object.keys(itemThemeTypes).map(k => {
                        return {label: itemThemeTypes[k].singular, value: k}
                    })}
                    disableEmpty={true}
                />

                <SelectInput
                    label="Редкость"
                    name="rarity"
                    options={Object.keys(itemRarityTypes).map(k => {
                        return {label: itemRarityTypes[k].singular, value: k}
                    })}
                    disableEmpty={true}
                />

                <ItemIconInput
                    name="icon"
                    label="Иконка"
                    maxSizeBytes={10 * 1024 * 1024}
                    validation={{
                        required: {
                            value: true,
                            message: 'Необходимо прикрепить!'
                        }
                    }}
                />

                <NumericInput
                    label="Сейчас в наличии"
                    name="amount_stored"
                    placeholder="0"
                    validation={{
                        required: {
                            value: true,
                            message: 'Необходимо заполнить!'
                        }
                    }}
                />

                <RoublePriceInput
                    label="Цена в рублях"
                    name="price"
                    placeholder="0"
                />
            </Form>
        </Page>
    )

}