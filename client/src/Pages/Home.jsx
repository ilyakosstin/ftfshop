import FTFGtid from "../Components/FTF/FTFGrid";
import Page from "../Components/Page";
import { useContext } from "react";
import { ftfContext } from "../utils";

export default function Home() {
    const {inspectItem} = useContext(ftfContext)

    return (
        <Page documentTitle="Главная">
            <FTFGtid onClick={(item) => inspectItem(item)}/>
        </Page>
    )
}