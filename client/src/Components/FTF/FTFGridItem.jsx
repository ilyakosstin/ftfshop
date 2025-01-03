import { ftfContext, fileURL, itemRarityTypes, backURL, itemThemeTypes, roubleLabel, nItemsLabel, getFTFComboItemCount } from "../../utils"
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import { useContext } from "react";


function BoundedCenteredAspectBox({children, aspectRatio}) {
    return (
        <div className="max-w-full max-h-full top-[50%] translate-y-[-50%] mx-auto relative" style={{aspectRatio: aspectRatio ?? '1/1'}}>
            {children}
        </div>
    )
}

function FTFUnitIcon({item}) {
    return (
        <div className="h-full w-full">
            <BoundedCenteredAspectBox>
                <img 
                    className="w-full h-full drop-shadow-lg"
                    src={fileURL(item.icon_file.id)}
                    alt="FTF_UNIT_ICON"
                />
            </BoundedCenteredAspectBox>
        </div>
    )
}

function FTFSetIcon({item}) {
    return (
        <div className="h-full w-full">
            <BoundedCenteredAspectBox>
                <FTFItemIcon item={item.hammer_unit} type="FTF_UNIT"/>
                <div className="absolute w-1/2 min-w-[30px] aspect-square right-0 bottom-0">
                    <FTFItemIcon item={item.gem_unit} type="FTF_UNIT"/>
                </div>
            </BoundedCenteredAspectBox>
        </div>
    )
}

function FTFComboSimpleIcon({item}) {
    const toRender = item.items.slice(0, 3)
    
    return (
        <div className="flex h-full w-full items-center">
            {toRender.map((item, i) => (
                <div className="w-full h-full" key={i}>
                    <FTFItemIcon item={item.item}/>
                </div>
            ))}
        </div>
    )
}

function FTFComboStackIcon({item}) {
    const toRender = []

    item.items.forEach(comboItem => {
        if (comboItem.item.type === 'GEM' || toRender.length == 3)
            return
        toRender.push(comboItem)
    })

    item.items.forEach(comboItem => {
        if(comboItem.item.type !== 'GEM' || toRender.length == 3)
            return
        toRender.unshift(comboItem)
    })

    const ax = 15
    const ay = 9
    const bx = 100 - ax * (toRender.length - 1)
    const by = 100 - ay * (toRender.length - 1)

    return (
        <div className="h-full w-full">
            <BoundedCenteredAspectBox aspectRatio="1.5/1">
                {toRender.map((item, i) => (
                    <div key={i} className="absolute" style={{top: `${i*ay}%`, left: `${i*ax}%`, width: `${bx}%`, height: `${by}%`}}>
                        <FTFItemIcon item={item.item}/>
                    </div>
                ))}
            </BoundedCenteredAspectBox>
        </div>
    )
}

export function FTFItemIcon({item}) {
    if (item.shop_type == 'FTF_UNIT') {
        return <FTFUnitIcon item={item}/>
    }
    else if(item.shop_type == 'FTF_SET') {
        return <FTFSetIcon item={item}/>
    }
    else if(item.shop_type == 'FTF_COMBO') {
        return <FTFComboStackIcon item={item}/>
    }
    else {
        return <>UNKNOWN TYPE</>
    }
}

export function FTFGridItemWrapper({children, onClick}) {
    
    return (
        <div className="w-full shadow-md cursor-pointer rounded-xl hover:shadow-lg p-3 relative" onClick={onClick}>
            {children}
        </div>
    )
}

export function FTFRarityLabel({name, plural}) {
    if (!itemRarityTypes[name])
        return <span>ERROR</span>
    return <span className="truncate" style={{color:itemRarityTypes[name].color}}>{plural? itemRarityTypes[name].plural : itemRarityTypes[name].singular}</span>
}

export function FTFThemeLabel({name, plural}) {   
    if (!itemThemeTypes[name])
        return <span>ERROR</span>
    return <span className="truncate" style={{color:itemThemeTypes[name].color}}>{plural? itemThemeTypes[name].plural : itemThemeTypes[name].singular}</span>
}

export function FTFCompactGridItem({item, count, onClick}) {
    return (
        <FTFGridItemWrapper onClick={onClick}>
            <div className="grid grid-cols-[1fr_auto]">
                <div className="col-span-2 h-[100px] w-full justify-self-center">
                    <FTFItemIcon item={item}/>
                </div>
                <span className="text-md font-semibold truncate col-span-2">{item.name}</span>
                <span>
                    {item.shop_type == 'FTF_COMBO' && nItemsLabel(getFTFComboItemCount(item), 'предмет', 'предмета', 'предметов')}
                    {item.shop_type != 'FTF_COMBO' && <FTFRarityLabel name={item.rarity}/>}
                </span>
                <span className="justify-self-end">
                    {count > 1? count + 'шт' : ''}
                </span>
                <span>
                    {item.shop_type != 'FTF_COMBO' && <FTFThemeLabel name={item.theme}/>}
                </span>
                <span className="text-lg font-semibold self-end justify-self-end">{roubleLabel(item.price)}</span>
            </div>
        </FTFGridItemWrapper>
    )
}

export default function FTFGridItem({item, onClick}) {
    const {shoppingCart} = useContext(ftfContext)
    const isInShoppingCart = shoppingCart.search(item) !== null
    const src = backURL(`/baked_icon/${item.shop_type}/${item.id}`)

    return (
        <FTFGridItemWrapper onClick={onClick}>
            <div className="grid grid-cols-[1fr_auto] gap-x-1 gap-y-1">
                <div className="h-[130px] w-full flex justify-center col-span-2">
                    <img
                        className="h-full max-w-full object-cover"
                        src={src}
                        alt="FTF_ITEM_ICON"
                    />
                </div>
                <span className="text-lg font-semibold col-span-2 truncate">{item.name}</span>

                {item.num_available > 0 && <span className="opacity-80">{item.num_available} в наличии</span>}
                {item.num_available == 0 && <span className="text-red-400">Нет в наличии</span>}

                <span className="opacity-80 ml-auto">
                    {item.shop_type == 'FTF_UNIT' && item.type == 'HAMMER' && 'Молот'}
                    {item.shop_type == 'FTF_UNIT' && item.type == 'GEM' && 'Гем'}
                    {item.shop_type == 'FTF_SET' && 'Сет'}
                    {item.shop_type == 'FTF_COMBO' && 'Набор'}
                </span>

                {(item.shop_type == 'FTF_UNIT' || item.shop_type == 'FTF_SET') && (
                    <>
                        <FTFRarityLabel name={item.rarity}/>
                        <FTFThemeLabel name={item.theme}/>
                    </>
                )}

                {item.shop_type == 'FTF_COMBO' && (
                    <>
                        <span>{nItemsLabel(item.num_items, 'предмет', 'предмета', 'предметов')}</span>
                        <span className="underline">Экономия {roubleLabel(item.saving)}</span>
                    </>
                )}

                <span className="text-xl font-semibold self-end row-span-2 row-start-4 col-start-2 justify-self-end">{roubleLabel(item.price)}</span>
            </div>

            {isInShoppingCart && (
                <div className="absolute top-[8px] left-[8px] flex gap-1">
                    <ShoppingCartIcon sx={{color:'gray'}} fontSize="small" />
                    <span className="opacity-80 text-sm">В корзине</span>
                </div>
            )}
        </FTFGridItemWrapper>
    )

}
