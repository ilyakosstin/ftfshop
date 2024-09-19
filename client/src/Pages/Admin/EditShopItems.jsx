import FTFGtid from "../../Components/FTF/FTFGrid";
import Page from "../../Components/Page";
import { useContext, useState, useRef } from "react";
import { ftfContext, nItemsLabel, roubleLabel, quickFetchPostFormData, quickFetchPostJSON, quickFetch} from "../../utils";
import {Dialog, DialogActions, DialogTitle, DialogContent, Button} from "@mui/material"
import Form from "../../Components/Form/Form";
import { SimpleInput, ItemIconInput, Counter, RoublePriceInput } from "../../Components/Form/Input";
import { FTFItemPicker } from "./AddFTFCombo";

function EditFTFUnit({item, handleResult, methodsRef}) {
    
    const handleSubmit = (data) => {
        const toSend = {
            name: data.name,
            price: data.price,
            amount_stored_delta: data.amount_stored - item.amount_stored,
            icon: data.icon ?? null
        }

        return handleResult(quickFetchPostFormData('/shop/edit_ftf_unit/' + item.id, toSend), false)
    }

    const handleDelete = () => {
        if(!confirm('Вы уверены?')) return
        return handleResult(quickFetch('/shop/delete_ftf_unit/' + item.id), true)
    }

    return (
        <Form 
            methodsRef={methodsRef}
            disableSubmitButton={true}
            onSubmit={handleSubmit}
            defaultValues={{
                amount_stored: item.amount_stored,
                name: item.name,
                price: item.price
            }}
            hints={[
                {label: 'Удалить', action: handleDelete}
            ]}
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

            <ItemIconInput
                name="icon"
                label="Новая иконка"
                maxSizeBytes={10 * 1024 * 1024}
            />

            <RoublePriceInput
                label="Цена в рублях"
                name="price"
                placeholder="0"
            />
            
            <Counter
                label="Количество товара"
                name="amount_stored"
                minValue={0}
                maxValue={99}
                clearButton={true}
            />
        </Form>
    )

}


function EditFTFSet({item, handleResult, methodsRef}) {
    
    const handleSubmit = (data) => {
        const toSend = {
            name: data.name,
            amount_stored_delta: data.amount_stored - item.amount_stored
        }

        return handleResult(quickFetchPostJSON('/shop/edit_ftf_set/' + item.id, toSend), false)
    }

    const handleDelete = () => {
        if(!confirm('Вы уверены?')) return
        return handleResult(quickFetch('/shop/delete_ftf_set/' + item.id), true)
    }

    return (
        <Form 
            methodsRef={methodsRef}
            disableSubmitButton={true}
            onSubmit={handleSubmit}
            defaultValues={{
                amount_stored: item.amount_stored,
                name: item.name,
                price: item.price
            }}
            hints={[
                {label: 'Удалить', action: handleDelete}
            ]}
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
            
            <Counter
                label="Количество товара"
                name="amount_stored"
                minValue={0}
                maxValue={99}
                clearButton={true}
            />
        </Form>
    )
}


function EditFTFCombo({item, handleResult, methodsRef}) {
    const [items, setItems] = useState([])
    const [error, setError] = useState(null)

    const loadDefaultValues = () => {
        return quickFetch('/shop/ftf_combo/' + item.id)
        .then(r => {
            if(r.error)
                throw Error()
            setItems(r.ftf_combo.items)
            return {
                name: r.ftf_combo.name,
                price: r.ftf_combo.price,
                items: r.ftf_combo.items
            }
        }).catch(() => {
            setError(true)
        })
    }

    const handleSubmit = (data) => {
        const toSend = {
            price: data.price,
            name: data.name,
            items: data.items.map(item_ => {
                return {count: item_.count, type: item_.item.shop_type, id: item_.item.id}
            })
        }
        return handleResult(quickFetchPostJSON('/shop/edit_ftf_combo/' + item.id, toSend), false)
    }

    const handleDelete = () => {
        if(!confirm('Вы уверены?')) return
        return handleResult(quickFetch('/shop/delete_ftf_combo/' + item.id), true)
    }

    let totalCount = 0
    let summedPrice = 0

    items.forEach(item_ => {
        summedPrice += item_.count * item_.item.price
        totalCount += item_.count
    })

    if (error)
        return <>Возникла ошибка при загрузке набора.</>

    return (
        <Form 
            methodsRef={methodsRef}
            disableSubmitButton={true}
            onSubmit={handleSubmit}
            defaultValues={() => loadDefaultValues()}
            hints={[
                {label: 'Удалить', action: handleDelete}
            ]}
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
                maxHeight={275}
            />

            <ul className="text-lg">
                <li>Набор из {nItemsLabel(totalCount, 'предмета', 'предметов', 'предметов')}</li>
                <li>Стоимость по отдельности: {roubleLabel(summedPrice)}</li>
            </ul>

        </Form>
    )
}



function EditItemDialog({open, item, updateItems, onClose}) {
    const methodsRef = useRef(null)

    const handleSave = () => {
        if(!methodsRef.current)
            return
        methodsRef.current.handledSubmit()
    }

    const handleResult = (resultPromise, deleted) => {
        return resultPromise
            .then(r => {
                if(r.error == 'INVALID_DATA')
                    return {muiAlert:'error', value: 'Введены неверные данные!'}
                else if(r.error == 'NOT_FOUND')
                    return {muiAlert:'error', value: 'Товар не найден!'}
                else if(r.error == 'SET_PREVENTS_DELETION')
                    return {muiAlert:'error', value: 'Нельзя удалить этот товар, пока он входит в сет!'}
                else if(r.error == 'NO_PERMISSION')
                    return {muiAlert:'error', value: 'Нет полномочий!'}
                else if(r.error)
                    return {muiAlert:'error', value: 'Произошла непредвиденная ошибка!'}

                updateItems()

                if(deleted)
                    onClose()

                return {
                    muiAlert:'success', 
                    value: 'Товар успешно изменен!'
                }
            })
            .catch(() => {
                return {muiAlert:'error', value: 'Потеряно соединение с сервером!'}
            })
            .then((result) => {
                methodsRef.current.setResult(result)
            })
    }


    return (
        <Dialog open={open} onClose={onClose}>
            <DialogTitle>Редактировать</DialogTitle>
            <DialogContent>
                <div className="max-w-full w-[400px]">
                    {item && item.shop_type == 'FTF_UNIT' && <EditFTFUnit item={item} handleResult={handleResult} methodsRef={methodsRef}/>}
                    {item && item.shop_type == 'FTF_SET' && <EditFTFSet item={item} handleResult={handleResult} methodsRef={methodsRef}/>}
                    {item && item.shop_type == 'FTF_COMBO' && <EditFTFCombo item={item} handleResult={handleResult} methodsRef={methodsRef}/>}
                </div>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onClose}>Закрыть</Button>
                <Button variant="contained" onClick={handleSave}>Сохранить</Button>
            </DialogActions>
        </Dialog>
    )
}


export default function EditShopItems() {
    const [editData, setEditData] = useState(null)

    return (
        <Page title="Редактировать товары">
            <FTFGtid onClick={(item, updateItems) => setEditData({item, updateItems, open: true})}/>
            <EditItemDialog
                item={editData? editData.item : null}
                updateItems={editData? editData.updateItems : null}
                open={editData? editData.open : false}
                onClose={() => setEditData({...editData, open: false})}
            />
        </Page>
    )
}