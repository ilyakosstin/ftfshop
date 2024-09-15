import { quickFetch } from "../utils";
import Coupon from "../Components/Coupon";
import Page from "../Components/Page";
import { useState, useEffect } from "react";
import { Button } from "@mui/material";

export default function MyCoupons() {
    const [data, setData] = useState(null)

    useEffect(() => {
        quickFetch('/shop/my_coupons')
        .then(setData)
        .catch(() => setData({error:'CATCH'}))
    }, [])

    if (!data)
        return <>Загрузка...</>
    else if(data.error)
        return <>Не удалось загрузить Ваши купоны.</>
    else if (data.coupons.length == 0)
        return <>У вас нет купонов.</>
    
    return (
        <Page title="Ваши купоны">
            <ul>
                {data.coupons.map((c, i) => (
                    <li className="mb-1">
                        <Coupon coupon={c}/>
                    </li>
                ))}
            </ul>
            <div className="mt-5">
                <Button href="/" variant="contained">На главную</Button>
            </div>
        </Page>
    )

}