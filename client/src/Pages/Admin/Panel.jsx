import Page from '../../Components/Page'
import { Link } from '@mui/material'
import Form from '../../Components/Form/Form'
import { SimpleInput } from '../../Components/Form/Input'
import { robloxIdValidation } from '../Auth/Register'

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
            
            <div className="mt-3 w-[300px] max-w-full">
                <Form
                    submitButtonLabel="Найти"
                    onSubmit={(data) => {
                        location.replace('/user/' + data.roblox_id)
                    }}
                >
                    <SimpleInput
                        validation={robloxIdValidation}
                        name="roblox_id"
                        label="Искать пользователя по нику Роблокс"
                    />
                </Form>
            </div>

            <img 
                className="max-w-full w-[300px] mt-3 opacity-0"
                src="https://www.treehugger.com/thmb/iayN8kOoAdb190hXrlG9KdZEb8Q=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/__opt__aboutcom__coeus__resources__content_migration__mnn__images__2015__09__river-otters-lead-photo-86eef01e35714da9a6dd974f321e3504.jpg"
            />
        </Page>
    )
}