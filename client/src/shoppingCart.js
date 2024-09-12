import { areSameItems, quickFetch } from "./utils"

class ShoppingCart {

    constructor(forceUpdate) {
        const cartJSON = localStorage.getItem('shopping_cart')
        const cart = cartJSON === null? {items:[]} : JSON.parse(cartJSON)

        this.forceUpdate = forceUpdate
        this.items = []
        this.isLoading = true
        
        if (cart) {
            
            // skeleton
            this.items = cart.items.map(savedItem => {
                return {
                    count: savedItem.count,
                    isLoading: true,
                    item: {
                        id: savedItem.itemId,
                        shop_type: savedItem.itemType,
                        isLoading: true
                    }
                }
            })

            Promise.all(cart.items.map(savedItem => {
                if (!savedItem.itemType || !savedItem.itemId)
                    return null

                return quickFetch(`/shop/get_item/${savedItem.itemType}/${savedItem.itemId}`)
                .then(r => r.success? r.item : null)
                .catch(() => null)

            }))
            .then(items => {
                this.items = items.map((item, idx) => {
                    if(!item)
                        return null
                    return { count: cart.items[idx].count, item }
                }).filter(item => item != null)

                this.isLoading = false
                this.forceUpdate()
            })

        }

    }

    getPrice() {
        return this.items.reduce((s, i) => s + i.count * i.item.price, 0)
    }

    save() {
        const toSave = {
            items: this.items.map((cartItem) => {
                return {
                    count: cartItem.count,
                    itemType: cartItem.item.shop_type,
                    itemId: cartItem.item.id
                }
            })
        }

        localStorage.setItem('shopping_cart', JSON.stringify(toSave))
    }

    update(item, count=1) {
        let didUpdate = false
        
        this.items.forEach((cartItem, i) => {
            if (areSameItems(cartItem.item, item)) {
                this.items[i] = {count: count, item: item}
                didUpdate = true
            }
        })

        if (!didUpdate)
            this.items.push({item, count})
        
        this.items = this.items.filter(cartItem => cartItem.count > 0)

        this.save()
        this.forceUpdate()
    }

    delete(item) {
        this.items = this.items.filter(cartItem => !areSameItems(cartItem.item, item))

        this.save()
        this.forceUpdate()
    }

    clear() {
        this.items = []
        this.save()
        this.forceUpdate()
    }

    find(item) {
        return this.items.find(cartItem => areSameItems(cartItem.item, item)) ?? null
    }

    search(item) {
        return this.find(item)
    }

}

export default ShoppingCart