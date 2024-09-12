import Form from "../../Components/Form/Form";
import Page from "../../Components/Page";
import { simpleSearch, roubleLabel, quickFetch, itemThemeTypes, itemRarityTypes, fileURL, quickFetchPostJSON, trimMultilineText } from "../../utils";
import { SimpleInput, SelectInput, NumericInput,InputWrapper} from "../../Components/Form/Input";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import { Radio } from "@mui/material";


function FTFUnitRadioInput({label, name, type, validation, onChange}) {
    const [data, setData] = useState(null)
    const [pickedId, setPickedId] = useState(null)
    const {register, setValue, getValues} = useFormContext()

    useEffect(() => {
        quickFetch('/shop/get_ftf_units?without_set_parent=1&type='+type)
        .then(units => setData({units: units, showedUnits: units}))
        .catch(() => setData({error: 'CATCH'}))

        register(name, {...validation})
    }, [])

    const handlePick = (id) => {
        setPickedId(id)
        setValue(name, id)
        onChange(id, data.units.find(u => u.id == id))
    }

    const handleSearch = (query) => {
        if(!data || !data.units)
            return

        setData({
            units: data.units,
            showedUnits: simpleSearch(query, data.units.map(u => u.name))
                .map(idx => data.units[idx])
        })
    }

    return (
        <InputWrapper name={name} label={label}>
            {!data && <>Загрузка...</>}
            {data && data.error && <>Не удалось загрузить предметы.</>}

            {data && !data.error && (
            <div className="flex flex-col gap-3 bg-gray-200 p-3 rounded-xl w-[350px] max-w-full">
                <input 
                    type="text"
                    placeholder="Поиск..."
                    className="w-full px-2 py-1 font-lg border rounded-md"
                    onChange={(e) => handleSearch(e.target.value)}
                />

                <ul className="w-full max-h-[400px] overflow-y-auto">
                    {data.showedUnits.map((u, i) => (
                        <li key={i} className="w-full flex gap-1 items-center cursor-pointer hover:bg-gray-300 px-1 rounded-lg" onClick={() => handlePick(u.id)}>
                            <img src={fileURL(u.icon_file.id)} className="h-[50px]"/>
                            <span className="truncate text-lg">{u.name}</span>
                            <div className="ml-auto">
                                <Radio
                                    checked={u.id == pickedId}
                                />
                            </div>
                        </li>
                    ))}
                    {data.showedUnits.length == 0 && <>Пусто.</>}
                </ul>    

            </div>


            )}
        </InputWrapper>

    )


}


export default function AddFTFSet() {
    const [hammer, setHammer] = useState(null)
    const [gem, setGem] = useState(null)
    
    const handleSubmit = (data) => {
        return quickFetchPostJSON('/shop/create_ftf_set', data)
        .then(r => {
            if(r.error == 'INVALID_DATA')
                return {muiAlert:'error', value: 'Введены неверные данные!'}
            else if(r.error)
                return {muiAlert:'error', value: 'Произошла непредвиденная ошибка!'}
            return {
                muiAlert:'success', 
                value: 'Сет успешно создан!'
            }
        })
        .catch(() => {
            return {muiAlert:'error', value: 'Потеряно соединение с сервером!'}
        })
    }

    return (
        <Page title="Создать сет">
            <Form 
                onSubmit={handleSubmit}
                submitButtonLabel="Создать"
                defaultValues={{
                    rarity: 'COMMON',
                    theme: 'STANDARD'
                }}
            >
                <SimpleInput 
                    label="Имя сета"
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

                <FTFUnitRadioInput
                    name="hammer_unit_id"
                    label="Молот"
                    type="HAMMER"
                    validation={{
                        required: {
                            value: true,
                            message: 'Необходимо выбрать!'
                        }
                    }}
                    onChange={(_, hammer) => setHammer(hammer)}
                />

                <FTFUnitRadioInput
                    name="gem_unit_id"
                    label="Гем"
                    type="GEM"
                    validation={{
                        required: {
                            value: true,
                            message: 'Необходимо выбрать!'
                        }
                    }}
                    onChange={(_, gem) => setGem(gem)}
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

                {hammer && gem && (
                    <span className="text-2xl font-semibold">
                        Цена сета: {roubleLabel(hammer.price + gem.price)} 
                    </span>
                )}

            </Form>
        </Page>
    )
}