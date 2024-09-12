import Page from '../../Components/Page'
import { Link } from '@mui/material'


export default function Panel() {
    return (
        <Page title="Панель админа">
            <ul>
                <li><Link href="/add_ftf_unit">Добавить единичный товар (топор или гем)</Link></li>
                <li><Link href="/add_ftf_set">Добавить сет (топор + гем)</Link></li>
                <li><Link href="/add_ftf_combo">Добавить набор (сеты и единичные товары)</Link></li>
                <li><Link href="/edit_shop_items">Смотреть позиции</Link></li>
                <li><Link href="/all_orders">Все заказы</Link></li>
            </ul>
        </Page>
    )
}