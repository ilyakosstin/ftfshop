import { useEffect, useState, useContext } from "react";
import { RawSimpleInput } from "../Form/Input";
import { quickFetch, itemRarityTypes, itemThemeTypes, simpleSearch, ftfContext, areSameItems} from "../../utils";
import {Select, MenuItem, Link, IconButton} from "@mui/material"
import FTFGridItem from "./FTFGridItem";
import { FTFThemeLabel, FTFRarityLabel } from "./FTFGridItem";
import SearchIcon from '@mui/icons-material/Search';
import InfiniteScroll from 'react-infinite-scroller';


function ftfComboContainsTheme(combo, theme) {
    return combo.items.some(item => item.item.theme == theme)
}

function ftfComboContainsRarity(combo, rarity) {
    return combo.items.some(item => item.item.rarity == rarity)
}

export default function FTFGtid({onClick}) {
    const {shoppingCart} = useContext(ftfContext)

    const [pagination, setPagination] = useState({page: -1, items: [], hasMore: true})
    const [error, setError] = useState(null)

    const [type, setType] = useState('ALL')
    const [theme, setTheme] = useState('ALL')
    const [rarity, setRarity] = useState('ALL')
    const [query, setQuery] = useState('')

    const [selectorsOpen, setSelectorsOpen] = useState(false)

    const loadItems = () => {
        const params = {
            type, theme,
            rarity, query,
            page: pagination.page + 1
        }

        return quickFetch('/shop/items', params)
        .then(r => {
            setPagination({
                page: pagination.page + 1,
                items: [...pagination.items, ...r.items],
                hasMore: r.items.length > 0
            })
        })
        .catch(() => setError('CATCH'))
    }

    const resetItems = () => {
        setPagination({page: -1, items: [], hasMore: true})
    }

    useEffect(() => {
        loadItems()
    }, [])



    return (
        <>
            <div className="w-full mb-3">
                <div className="w-full flex gap-2 items-center">
                    <RawSimpleInput
                        type="text"
                        placeholder="Поиск"
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    <IconButton onClick={resetItems}>
                        <SearchIcon/>
                    </IconButton>
                </div>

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
                                onChange={e => {
                                    setType(e.target.value)
                                    resetItems()
                                }}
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
                                onChange={e => {
                                    setRarity(e.target.value)
                                    resetItems()
                                }}>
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
                                onChange={e => {
                                    setTheme(e.target.value)
                                    resetItems()
                                }}>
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
            
            {!error && pagination && (
                <InfiniteScroll
                    threshold={100}
                    loadMore={loadItems}
                    initialLoad={true}
                    hasMore={pagination.hasMore}
                    useWindow={false}
                    loader={<p key={1} className="text-center w-full mt-4 text-lg">Загрузка...</p>}
                >
                    <ul key={2} className="grid gap-2 w-full" style={{gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))'}}>
                        {pagination.items.map((item, i) => (
                            <li 
                                className="w-full"
                                key={i} 
                                onClick={() => onClick(item, resetItems)}
                            >
                                <FTFGridItem item={item}/>
                            </li>
                        ))}
                    </ul>    
                </InfiniteScroll>
            )}

            {error && (
                <p className="text-center w-full mt-4 text-lg">Произошла ошибка!</p>
            )}

            {!error && pagination && pagination.page == 0 && pagination.items.length == 0 && (
                <p className="text-center w-full mt-4 text-lg">Пусто.</p>
            )}

        </>
    )
}


