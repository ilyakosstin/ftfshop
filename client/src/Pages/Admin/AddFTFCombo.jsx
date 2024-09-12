import Form from "../../Components/Form/Form";
import Page from "../../Components/Page";
import { nItemsLabel,simpleSearch, roubleLabel, areSameItems, quickFetch, itemThemeTypes, itemRarityTypes, fileURL, quickFetchPostJSON, trimMultilineText } from "../../utils";
import { SimpleInput, SelectInput, RoublePriceInput,InputWrapper, RawCounter} from "../../Components/Form/Input";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import { Radio, Checkbox, FormControlLabel, IconButton } from "@mui/material";


export function FTFItemPicker({label, name, validation, onChange, maxHeight}) {
    const [items, setItems] = useState(null)
    const [showedItems, setShowedItems] = useState(null)
    const [error, setError] = useState(null)
    const [query, setQuery] = useState('')
    const [onlyAdded, setOnlyAdded] = useState(false)
    const {register, setValue, getValues } = useFormContext()

    useEffect(() => {
        register(name, {...validation})

        Promise.all([
            quickFetch('/shop/get_ftf_units'),
            quickFetch('/shop/get_ftf_sets')
        ])
        .then((arr) => {
            const [units, sets] = arr
            const loadedItems = [...units, ...sets].map((item, i) => {
                return {item: item, count: 0, idx: i}
            })
            const formData = getValues(name) ?? []

            loadedItems.forEach((loadedItem) => {
                const fi = formData.find((formItem) => areSameItems(formItem.item, loadedItem.item))
                if (fi)
                    loadedItem.count = fi.count
            })

            setItems(loadedItems)
            setValue(name, formData)
        })
        .catch(() => {
            setError('CATCH')
            setValue(name, [])
        })
    }, [])

    const updateItem = (itemIdx, newItem) => {
        const newItems = [
            ...items.slice(0, itemIdx),
            newItem,
            ...items.slice(itemIdx + 1)
        ]

        const formValue = newItems.filter(i => i.count > 0)

        setValue(name, formValue)

        if (onChange)
            onChange(formValue)

        setItems(newItems)
        setShowedItems(showedItems.map(si => newItems[si.idx]))
    }

    const applySelectors = () => {
        if(!items)
            return

        let showedItems = simpleSearch(query, items.map(i => i.item.name))
            .map(idx => items[idx])

        showedItems = onlyAdded? showedItems.filter(i => i.count > 0) : showedItems

        showedItems = [
            ...showedItems.filter(i => i.count > 0),
            ...showedItems.filter(i => i.count == 0)
        ]

        setShowedItems(showedItems)
    }

    const handleSetCount = (itemIdx, count) => {
        updateItem(itemIdx, {...items[itemIdx], count: count})
    }

    if(!showedItems)
        applySelectors()

    return (
        <InputWrapper name={name} label={label}>
            {!items && !error && <>Загрузка...</>}
            {!items && error && <>Не удалось загрузить предметы.</>}
            {!error && showedItems && (
            <div className="flex flex-col gap-1 bg-gray-200 p-3 rounded-xl w-[400px] max-w-full" style={{maxHeight: (maxHeight??400) +'px'}}>
                <input 
                    type="text"
                    placeholder="Поиск..."
                    className="w-full px-2 py-1 font-lg border rounded-md"
                    onChange={(e) => {
                        setQuery(e.target.value)
                        setShowedItems(null)
                    }}
                />
                <div>
                    <FormControlLabel
                        control={
                            <Checkbox 
                                checked={onlyAdded}
                                onClick={() => {
                                    setOnlyAdded(!onlyAdded)
                                    setShowedItems(null)
                                }}
                            />
                        }
                        label="Только добавленные"
                    />
                </div>
                
                <ul className="w-full max-h-full overflow-y-auto">
                    {showedItems.map((item, showedIdx) => (
                        <li
                            key={item.idx} className={"w-full flex gap-1 items-center px-1 rounded-lg hover:bg-gray-300 " + (item.count == 0 && 'cursor-pointer')}
                            onClick={() => {
                                if (item.count == 0)
                                    handleSetCount(item.idx, 1)
                            }}
                        >
                            <img src={fileURL(item.item.shop_type == 'FTF_UNIT'? item.item.icon_file.id : item.item.hammer_unit.icon_file.id)} className="h-[50px]"/>
                            <span className="truncate text-lg">{item.item.shop_type == 'FTF_UNIT'? item.item.name : item.item.name + ' [СЕТ]'}</span>
                            <div className="ml-auto flex items-center gap-2">
                                {item.count > 0 && (
                                    <RawCounter
                                        value={item.count}
                                        onChange={(count) => {
                                            handleSetCount(item.idx, count)
                                        }}
                                        minValue={0}
                                        maxValue={20}
                                    />
                                )}
                                <Checkbox
                                    checked={item.count > 0}
                                    onClick={() => {
                                        if (item.count > 0)
                                            handleSetCount(item.idx, 0)
                                    }}
                                />
                            </div>
                        </li>
                    ))}
                    {showedItems.length == 0 && <>Пусто.</>}
                </ul>    


            </div>
            )}
        </InputWrapper>

    )

}


export default function AddFTFCombo() {
    const [items, setItems] = useState([])
    
    const handleSubmit = (data) => {
        const toSend = {
            name: data.name,
            price: data.price,
            items: data.items.map(item => {
                return {count: item.count, type: item.item.shop_type, id: item.item.id}
            })
        }

        return quickFetchPostJSON('/shop/create_ftf_combo', toSend)
        .then(r => {
            if(r.error == 'INVALID_DATA')
                return {muiAlert:'error', value: 'Введены неверные данные!'}
            else if(r.error)
                return {muiAlert:'error', value: 'Произошла непредвиденная ошибка!'}
            return {
                muiAlert:'success', 
                value: 'Набор успешно создан!'
            }
        })
        .catch(() => {
            return {muiAlert:'error', value: 'Потеряно соединение с сервером!'}
        })
    }
    
    let totalCount = 0
    let summedPrice = 0

    items.forEach(item => {
        summedPrice += item.count * item.item.price
        totalCount += item.count
    })

    return (
        <Page title="Создать набор">
            <Form 
                onSubmit={handleSubmit}
                submitButtonLabel="Создать"
            >
                <SimpleInput 
                    label="Имя набора"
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

                <RoublePriceInput
                    label="Цена в рублях"
                    name="price"
                    placeholder="0"
                />

                <FTFItemPicker
                    name="items"
                    label="Предметы"
                    validation={{
                        validate: {
                            empty: (v) => v && v.length > 0 || "Необходимо выбрать!"
                        }
                    }}
                    onChange={setItems}
                />

                <ul className="text-lg">
                    <li>Набор из {nItemsLabel(totalCount, 'предмета', 'предметов', 'предметов')}</li>
                    <li>Стоимость по отдельности: {roubleLabel(summedPrice)}</li>
                </ul>

            </Form>
        </Page>
    )
}
