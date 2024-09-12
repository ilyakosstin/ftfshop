import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { quickFetch } from "../../utils";
import Page from "../../Components/Page";

export default function User() {
    const {robloxId} = useParams()
    const [data, setData] = useState(null)

    useEffect(() => {

        quickFetch('/auth/user/' + robloxId)
        .then(r => {
            setData(r)
        })
        .catch(() => setData({error: 'CATCH'}))

    }, [])

    if (!data)
        return <>Загрузка.</>
    else if (data.error)
        return <>Ошибка.</>

    return (
        <Page documentTitle={robloxId}>
            <p className="text-xl font-semibold">{robloxId}</p>
            <p className="text-xl mt-2">{data.user.email}</p>

        </Page>
    )

}