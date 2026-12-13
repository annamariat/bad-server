import { PAGINATION_MAX_LIMIT } from '../config'
import escapeRegExp from './escapeRegExp'

const MAX_PAGE = 10000
const MAX_SEARCH_LENGTH = 100

const toInteger = (value: unknown, fallback: number) => {
    const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : NaN
    return Number.isNaN(parsed) ? fallback : parsed
}

// Страница и размер страницы. Лимит не больше maxLimit,
// чтобы одним запросом нельзя было выкачать всю базу
export const getPagination = (
    query: Record<string, unknown>,
    defaultLimit = PAGINATION_MAX_LIMIT,
    maxLimit = PAGINATION_MAX_LIMIT
) => {
    const page = Math.min(Math.max(toInteger(query.page, 1), 1), MAX_PAGE)
    const limit = Math.min(
        Math.max(toInteger(query.limit, defaultLimit), 1),
        maxLimit
    )
    return { page, limit, skip: (page - 1) * limit }
}

// Берём параметр, только если это строка (а не массив или объект)
export const getString = (value: unknown, maxLength = 100) =>
    typeof value === 'string' && value.length <= maxLength ? value : undefined

export const getNumber = (value: unknown) => {
    const str = getString(value, 20)
    if (str === undefined) {
        return undefined
    }
    const num = Number(str)
    return Number.isFinite(num) ? num : undefined
}

export const getDate = (value: unknown) => {
    const str = getString(value, 30)
    if (str === undefined) {
        return undefined
    }
    const date = new Date(str)
    return Number.isNaN(date.getTime()) ? undefined : date
}

// Сортировка только по разрешённым полям
export const getSort = (
    field: unknown,
    order: unknown,
    allowedFields: string[],
    defaultField = 'createdAt'
): Record<string, 1 | -1> => {
    const sortField =
        typeof field === 'string' && allowedFields.includes(field)
            ? field
            : defaultField
    return { [sortField]: order === 'asc' ? 1 : -1 }
}

// Поиск: экранируем спецсимволы, чтобы строка искалась как текст,
// а не как регулярное выражение (иначе ReDoS или ошибка на «+1»)
export const getSearchRegExp = (value: unknown) => {
    const search = getString(value, MAX_SEARCH_LENGTH)?.trim()
    return search ? new RegExp(escapeRegExp(search), 'i') : undefined
}
