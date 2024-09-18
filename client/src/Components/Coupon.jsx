import { Radio } from "@mui/material"
import { roubleLabel, getLocalizedDateLabel, couponDiscountLabel, applyCoupon, getBookPrice} from "../utils"

export function CrossedPrice({crossed, actual, label}) {

    return (
        <>
            <span>{label}: </span>
            {crossed && <span className="line-through opacity-85">{roubleLabel(crossed)}</span>}
            <b> {roubleLabel(actual)}</b>
        </>
    )
}

export function CrossedBuyPrice({orderPrice, coupon}) {
    return (
        <CrossedPrice
            label="Стоимость заказа"
            actual={coupon? applyCoupon(orderPrice, coupon) : orderPrice}
            crossed={coupon? orderPrice : null}
        />
    )
}

export function CrossedBookPrice({orderPrice, coupon, bookDays}) {

    return (
        <CrossedPrice
            label="Стоимость брони"
            actual={coupon? getBookPrice(applyCoupon(orderPrice, coupon), bookDays) : getBookPrice(orderPrice, bookDays)}
            crossed={coupon? getBookPrice(orderPrice, bookDays) : null}
        />
    )  
}

export function CrossedTotalPrice({orderPrice, coupon, bookDays}) {
    return (
        <CrossedPrice
            label="К оплате"
            actual={coupon? getBookPrice(applyCoupon(orderPrice, coupon), bookDays) + applyCoupon(orderPrice, coupon) : getBookPrice(orderPrice, bookDays) + orderPrice}
            crossed={coupon? getBookPrice(orderPrice, bookDays) + orderPrice : null}
        />
    )
}


export function CouponList({coupons}) {
    return (
        <ul className="flex flex-col gap-2 w-full">
            {coupons.map((c, i) => (
                <li key={i} className="w-full">
                    <Coupon 
                        coupon={c}
                    />
                </li>
            ))}
        </ul>
    )
}

export default function Coupon({ coupon, checked, onClick}) {

    return (
        <div className="max-w-[400px] rounded-xl w-full hover:shadow-sm grid grid-rows-[1fr_auto] grid-cols-[1fr_auto] cursor-pointer bg-gray-200 p-3" onClick={onClick}>
            <span className="text-lg">{couponDiscountLabel(coupon)}</span>
            <div className="self-center row-span-2">
                {(checked === true || checked === false) && (
                    <Radio checked={checked}/>
                )}
            </div>
            <span className="text-sm self-end">
                {!coupon.expire_date && <>Действует бессрочно</>}
                {coupon.expire_date && <>Действует до {getLocalizedDateLabel(new Date(coupon.expire_date))}</>}
            </span>

        </div>
    )

}