import { useEffect, useState, useContext } from "react";
import { RawSimpleInput } from "../Form/Input";
import { quickFetch, itemRarityTypes, itemThemeTypes, simpleSearch, ftfContext, areSameItems} from "../../utils";
import {Select, MenuItem, Link} from "@mui/material"
import FTFGridItem from "./FTFGridItem";
import { FTFThemeLabel, FTFRarityLabel } from "./FTFGridItem";


function ftfComboContainsTheme(combo, theme) {
    return combo.items.some(item => item.item.theme == theme)
}

function ftfComboContainsRarity(combo, rarity) {
    return combo.items.some(item => item.item.rarity == rarity)
}

export default function FTFGtid({onClick}) {
    const {shoppingCart} = useContext(ftfContext)
    const [error, setError] = useState(null)
    const [items, setItems] = useState(null)
    const [type, setType] = useState('ALL')
    const [theme, setTheme] = useState('ALL')
    const [rarity, setRarity] = useState('ALL')
    const [query, setQuery] = useState('')
    const [selectorsOpen, setSelectorsOpen] = useState(false)

    const getShowedItems = () => {
        if(!items)
            return null

        let showedItems = simpleSearch(query, items.map(i => i.name)).map(idx => items[idx])

        if(type != 'ALL')
            showedItems = showedItems.filter(si => si.shop_type == type)

        if (theme != 'ALL')
            showedItems = showedItems.filter(
                si => si.shop_type == 'FTF_COMBO' && ftfComboContainsTheme(si, theme)
                || si.shop_type != 'FTF_COMBO' && si.theme == theme
            )
        
        if (rarity != 'ALL')
            showedItems = showedItems.filter(
                si => si.shop_type == 'FTF_COMBO' && ftfComboContainsRarity(si, rarity)
                || si.shop_type != 'FTF_COMBO' && si.rarity == rarity
            )

        return showedItems
    }

    const loadItems = () => {
        return quickFetch('/shop/get_ftf_items')
        .then(r => {
            setItems([
                ...r.ftf_combos,
                ...r.ftf_sets,
                ...r.ftf_units     
            ])
        })
        .catch(() => setError('CATCH'))
    }

    useEffect(() => {
        loadItems()
    }, [])

    const updateItems = () => {
        loadItems()
    }

    const showedItems = getShowedItems()

    return (
        <div className="w-full">
            <div className="w-full mb-3">
                <RawSimpleInput
                    type="text"
                    placeholder="Поиск"
                    onChange={(e) => setQuery(e.target.value)}
                />

                {!selectorsOpen && (
                    <div className="mt-1">
                        <Link component="button" onClick={() => setSelectorsOpen(true)}>Параметры поиска...</Link>
                    </div>
                )}

                {selectorsOpen && (
                    <div className="w-full mt-2 gap-2 flex flex-wrap ">
                        <div className="flex gap-2 items-center grow min-w-[175px]">
                            <span>Тип:</span>
                            <Select 
                                value={type}
                                size="small"
                                sx={{width:"100%"}}
                                onChange={e => setType(e.target.value)}
                            >
                                <MenuItem value="ALL">Все</MenuItem>
                                <MenuItem value="FTF_UNIT">Молоты и гемы</MenuItem>
                                <MenuItem value="FTF_SET">Сеты (молот + гем)</MenuItem>
                                <MenuItem value="FTF_COMBO">Наши наборы</MenuItem>
                            </Select>
                        </div>

                        <div className="flex gap-2 items-center grow min-w-[175px]">
                            <span>Редкость:</span>
                            <Select
                                value={rarity}
                                size="small"
                                sx={{width:"100%"}}
                                onChange={e => setRarity(e.target.value)}>
                                <MenuItem value="ALL">Все</MenuItem>
                                {Object.keys(itemRarityTypes).map((k, i) => (
                                    <MenuItem value={k} key={i}>
                                        <FTFRarityLabel plural={true} name={k}/>
                                    </MenuItem>
                                ))}
                            </Select>
                        </div>

                        <div className="flex gap-2 items-center grow min-w-[175px]">
                            <span>Тема:</span>
                            <Select 
                                value={theme}
                                size="small"
                                sx={{width:"100%"}}
                                onChange={e => setTheme(e.target.value)}>
                                <MenuItem value="ALL">Все</MenuItem>
                                {Object.keys(itemThemeTypes).map((k, i) => (
                                    <MenuItem value={k} key={i}>
                                        <FTFThemeLabel plural={true} name={k}/>
                                    </MenuItem>
                                ))}
                            </Select>
                        </div>
                    </div>
                )}
            </div>

            {!items && !error && (
                <p className="text-center w-full mt-6 text-lg">Загрузка...</p>
            )}
            {error && (
                <p className="text-center w-full mt-6 text-lg">Произошла ошибка!</p>
            )}
            {!error && showedItems && showedItems.length == 0 && (
                <p className="text-center w-full mt-6 text-lg">Пусто.</p>
            )}


            {!error && showedItems && showedItems.length > 0 && (
                <ul className="grid gap-2 w-full" style={{gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))'}}>
                    {showedItems.map((item, i) => (
                        <li 
                            className="w-full"
                            key={i} 
                            onClick={() => onClick(item, updateItems)}
                        >
                            <FTFGridItem item={item}/>
                        </li>
                    ))}
                </ul>
            )}

        </div>
    )
}


