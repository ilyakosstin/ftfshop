import { useState, useEffect, useReducer, useMemo } from 'react'
import { IconButton, Link, ListItemIcon, Button, Badge, Drawer, List, ListItem, ListItemButton, ListItemText, Divider, Box} from '@mui/material'
import { ftfContext, quickFetch, roubleLabel } from './utils'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import ShopItemInspector from "./Components/ShopItemInspector"
import ShoppingCart from "./shoppingCart"
import MenuIcon from '@mui/icons-material/Menu';
import LoginIcon from '@mui/icons-material/Login';
import { DepositAlert } from './Pages/Deposit'

import Register from './Pages/Auth/Register'
import Login from './Pages/Auth/Login'
import ConfirmEmail from './Pages/Auth/ConfirmEmail'

import AddFTFUnit from './Pages/Admin/AddFTFUnit'
import AddFTFSet from './Pages/Admin/AddFTFSet'
import AddFTFCombo from './Pages/Admin/AddFTFCombo'
import EditShopItems from './Pages/Admin/EditShopItems'
import Panel from './Pages/Admin/Panel'
import AllOrders from './Pages/Admin/AllOrders'
import User from './Pages/Admin/User'

import Home from './Pages/Home'
import ShoppingCartPage from './Pages/ShoppingCart'
import Deposit from './Pages/Deposit'
import MyOrders from './Pages/MyOrders'
import MyCoupons from './Pages/MyCoupons'

import LogoutIcon from '@mui/icons-material/Logout';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import WalletIcon from '@mui/icons-material/Wallet';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';


export default function App() {
    const [, forceUpdate] = useReducer(x => x + 1, 0);
    const [currentUser, setCurrentUser] = useState(null)
    const [inspectData, setInspectData] = useState(null)
    const shoppingCart = useMemo(() => new ShoppingCart(forceUpdate), [])
    const [sideMenuOpen, toggleSideMenu] = useState(false)

    const inspectItem = (item, options) => {
        setInspectData({item, open: true, ...options})
    }

    const updateUserData = () => {
        return quickFetch('/auth/me')
        .then((r) => {
            if(r.error)
                throw Error()
            setCurrentUser(r.me)
        })
        .catch(() => setCurrentUser({id:-1}))
    }

    const logout = () => {
        return quickFetch('/auth/logout')
        .then(() => setCurrentUser({id:-1}))
        .catch(() => {})
    }

    useEffect(() => {
        updateUserData()
    }, [])

    return (
        <ftfContext.Provider 
            value={{
                currentUser, updateUserData, 
                shoppingCart, inspectItem,
                inspectData, setInspectData
            }}
        >
            <div className="w-full max-w-[900px] h-dvh mx-auto flex flex-col gap-2">
                <div className="flex gap-2 p-2">
                    <a href="/" className="font-semibold hover:underline text-2xl">FTFShop</a>

                    <nav className="w-full gap-3 justify-center hidden sm:flex">
                        {currentUser && currentUser.id > 0 && currentUser.is_admin && <Button href="/panel"><span className="text-gray-800">Панель админа</span></Button>}
                        <Button href="/my_orders"><span className="text-gray-800">Мои заказы</span></Button>
                    </nav>

                    <div className="gap-0 items-center hidden sm:flex">
                        {currentUser && currentUser.id < 0 && <Button variant="contained" href="/login">Войти</Button>}
                        {(!currentUser || currentUser && currentUser.id >= 0) && (
                            <>
                                <Button href="/deposit" endIcon={<WalletIcon  sx={{color:'gray'}}/>} size="large">
                                    <span className="text-black">{currentUser? roubleLabel(currentUser.balance) : '.'}</span>
                                </Button>
                                <IconButton href="/shopping_cart">
                                    <Badge badgeContent={shoppingCart.items.length} color="primary">
                                        <ShoppingCartIcon/>
                                    </Badge>
                                </IconButton>
                                <IconButton><HelpOutlineIcon/></IconButton>
                                <IconButton onClick={logout}><LogoutIcon/></IconButton>
                            </>
                        )}

                    </div>
                    
                    <div className="ml-auto sm:hidden">
                        <IconButton onClick={() => toggleSideMenu(true)}><MenuIcon/></IconButton>
                    </div>
                </div>

                <div className="h-full overflow-y-auto p-4">
                    <Router>
                        <Routes>
                            <Route path="/register" element={<Register/>}/>
                            <Route path="/login" element={<Login/>}/>
                            <Route path="/confirm_email/:key" element={<ConfirmEmail/>}/>

                            <Route path="/panel" element={<Panel/>}/>
                            <Route path="/add_ftf_unit" element={<AddFTFUnit/>}/>
                            <Route path="/add_ftf_set" element={<AddFTFSet/>}/>
                            <Route path="/add_ftf_combo" element={<AddFTFCombo/>}/>
                            <Route path="/edit_shop_items" element={<EditShopItems/>}/>
                            <Route path="/all_orders" element={<AllOrders/>}/>
                            <Route path="/user/:robloxId" element={<User/>}/>

                            <Route exact path="/" element={<Home/>}/>
                            <Route path="/shopping_cart" element={<ShoppingCartPage/>}/>
                            <Route path="/deposit" element={<Deposit/>}/>
                            <Route path="/my_orders" element={<MyOrders/>}/>
                            <Route path="/my_coupons" element={<MyCoupons/>}/>
                        </Routes>
                    </Router>
                </div>
            </div>

            {inspectData && (
                <ShopItemInspector 
                    open={inspectData.open}
                    item={inspectData.item}
                    previous={inspectData.previous}
                    onClose={() => setInspectData({...inspectData, open: false})}
                />
            )}

            <DepositAlert/>

            <Drawer
                open={sideMenuOpen}
                onClose={() => toggleSideMenu(false)}
                anchor="right"
            >   
                <div className="min-w-[200px]">
                    <List>
                        {currentUser && currentUser.id < 0 && (
                            <ListItem>
                                <ListItemButton href="/login">
                                    <ListItemIcon>
                                        <LoginIcon/>
                                    </ListItemIcon>
                                    <ListItemText>
                                        Войти
                                    </ListItemText>
                                </ListItemButton>
                            </ListItem> 
                        )}

                        {currentUser && currentUser.is_admin && (
                            <ListItem>
                                <ListItemButton href="/panel">
                                    <ListItemText>
                                        Панель админа
                                    </ListItemText>
                                </ListItemButton>
                            </ListItem>
                        )}

                        {currentUser && currentUser.id > 0 && (
                            <>
                                <ListItem>
                                    <ListItemButton href="/shopping_cart">
                                        <ListItemText>
                                            Корзина
                                        </ListItemText>
                                    </ListItemButton>
                                </ListItem>
                                <ListItem>
                                    <ListItemButton href="/my_orders">
                                        <ListItemText>
                                            Мои заказы
                                        </ListItemText>
                                    </ListItemButton>
                                </ListItem>
                                <ListItem>
                                    <ListItemButton onClick={logout}>
                                        <ListItemIcon>
                                            <LogoutIcon />
                                        </ListItemIcon>
                                        <ListItemText>
                                            Выйти
                                        </ListItemText>
                                    </ListItemButton>
                                </ListItem>
                            </>
                        )}
                    </List>
                </div>

            </Drawer>
        </ftfContext.Provider>

    )

}