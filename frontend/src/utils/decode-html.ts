// Сервер экранирует HTML в комментариях (& превращается в &amp; и т.д.).
// Чтобы показать человеку исходный текст, раскодируем сущности через
// DOMParser: он создаёт «неживой» документ, где скрипты не выполняются
// и картинки не загружаются. Результат выводим только как текст.
export function decodeHtmlEntities(value: string): string {
    if (!value) {
        return ''
    }
    const doc = new DOMParser().parseFromString(value, 'text/html')
    return doc.documentElement.textContent ?? ''
}
