import Page from "../Components/Page";
import { Link } from "@mui/material";

export default function Support() {

    return (
        <Page title="Поддержка">
            <p>С Вашими вопросами и пожеланиями вы можете обратиться к ним:</p>
            <ul className="pl-5 list-disc">
                <li><Link target="_blank" href="https://vk.com/somclovek13">VK: @somclovek13</Link></li>
                <li><Link target="_blank" href="https://vk.com/topxalmas">VK: @topxalmas</Link></li>
            </ul>
            <br/>
            <p>Если вы нашли баг на сайте, напишите разработчику:</p>
            <ul className="pl-5 list-disc">
                <li><Link target="_blank" href="https://t.me/ilyakosstin">Telegram: @ilyakosstin</Link></li>
            </ul>

        </Page>
    )

}