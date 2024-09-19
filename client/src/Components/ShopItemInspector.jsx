import { Dialog, DialogContent, DialogActions, Button } from "@mui/material";
import { FTFRarityLabel, FTFThemeLabel, FTFItemIcon, FTFGridItemWrapper, FTFCompactGridItem } from "./FTF/FTFGridItem";
import { useState, useEffect, useContext } from "react";
import { ftfContext, roubleLabel, quickFetch, nItemsLabel, getFTFComboItemCount, getFTFComboProfit, getFTFComboSumPrice} from "../utils";
import { RawCounter } from "./Form/Input";
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ClearIcon from '@mui/icons-material/Clear';
import DoneIcon from '@mui/icons-material/Done';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';


function FTFUnitSetInspectorProfile({item}) {
    return (
        <div className="max-w-full w-[400px] grid grid-cols-[auto_1fr_auto] gap-x-4 gap-y-0">
            <div className="aspect-square h-[130px] row-span-4">
                <FTFItemIcon type={item.shop_type} item={item}/>
            </div>  
            <span className="text-2xl font-semibold col-span-2">{item.name}</span>
            <span>Тема: <FTFThemeLabel name={item.theme}/></span>
            <span className="text-2xl font-semibold row-span-3 self-end">{roubleLabel(item.price)}</span>
            <span>Редкость: <FTFRarityLabel name={item.rarity}/></span>
            <span>{item.num_available} в наличии</span>
        </div>
    )
}

function FTFUnitInspectorProfile({item}) {
    return <FTFUnitSetInspectorProfile item={item}/>    
}

function FTFSetInspectorProfile({item}) {
    return <FTFUnitSetInspectorProfile item={item}/>
}


function FTFComboInspectorProfile({item}) {
    const {inspectItem, inspectData} = useContext(ftfContext)
    const [data, setData] = useState(null)

    useEffect(() => {
        setData(null)

        quickFetch('/shop/ftf_combo/' + item.id)
        .then(r => {
            if(r.error)
                throw Error()
            setData(r.ftf_combo)
        })
        .catch(() => {
            setData({
                error: 'CATCH'
            })
        })

    }, [item])

    if (!data)
        return <div className="max-w-full w-[800px]">Загрузка набора...</div>
    else if (data && data.error)
        return <div className="max-w-full w-[800px]">Возникла ошибка при загрузке набора.</div>

    return (
        <div className="grid grid-cols-[1fr_auto] max-w-full w-[800px]">
            <span className="text-2xl font-semibold col-span-2">{data.name}</span>
            <span>{nItemsLabel(getFTFComboItemCount(data), 'предмет', 'предмета', 'предметов')}</span>
            <span className="text-2xl font-semibold row-span-4 self-end">{roubleLabel(data.price)}</span>
            <span>Цена по отдельности: <span className="font-semibold">{roubleLabel(getFTFComboSumPrice(data))}</span></span>
            <span>Экономия: <span className="font-semibold">{roubleLabel(getFTFComboProfit(data))}</span></span>
            <span>{data.num_available} в наличии</span>

            <div className="w-full col-span-2 grid max-h-[400px] overflow-y-auto p-2" style={{gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))'}}>
                {data.items.map((item_, i) => (
                    <FTFCompactGridItem key={i} item={item_.item} count={item_.count} onClick={() => inspectItem(item_.item, {previous: inspectData })}/>
                ))}
            </div>
        </div>
    )
}

export default function ShopItemInspector({open, item, previous, onClose}) {
    const {shoppingCart, setInspectData } = useContext(ftfContext)
    const cartItem = shoppingCart.search(item)

    const handleAddToCart = () => {
        handleChangeCount(1)
    }

    const handleRemoveFromCart = () => {
        shoppingCart.delete(item)
    }

    const handleChangeCount = (count) => {
        if(count== 0) {
            handleRemoveFromCart()
            return
        }
        shoppingCart.update(item, count)
    }

    const openPrevious = () => {
        setInspectData(previous)
    }


    return (
        <Dialog open={open} onClose={onClose}>
            <DialogContent>
                <div className="max-w-full">
                    {item.shop_type == 'FTF_UNIT' && <FTFUnitInspectorProfile item={item}/>}
                    {item.shop_type == 'FTF_SET' && <FTFSetInspectorProfile item={item}/>}
                    {item.shop_type == 'FTF_COMBO' && <FTFComboInspectorProfile item={item}/>}
                </div>
                {cartItem && (
                    <div className="mt-3 flex flex-col gap-1 items-start">
                        <span className="text-lg flex items-center gap-1">В корзине <DoneIcon/></span>
                        <div className="flex items-center gap-2">
                            <RawCounter value={cartItem.count} onChange={(count) => handleChangeCount(count)}/>
                            <Button startIcon={<ClearIcon/>} color="error" variant="outlined" size="small" onClick={handleRemoveFromCart}>Удалить</Button>
                        </div>

                    </div>
                )}
            </DialogContent>
            <DialogActions>
                {previous && <Button variant="outlined" onClick={openPrevious}>Назад</Button>}
                {!previous && <Button variant="outlined" onClick={onClose}>Закрыть</Button>}
                {!cartItem && (
                    <Button 
                        variant="contained"
                        startIcon={<AddShoppingCartIcon/>}
                        onClick={handleAddToCart}
                    >
                        В корзину
                    </Button>
                )}
            </DialogActions>
        </Dialog>
    )

}