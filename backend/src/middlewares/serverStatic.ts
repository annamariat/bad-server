import express from 'express'

// Раздача картинок и других файлов из папки public.
// express.static сам нормализует путь и не выпускает запрос за пределы
// baseDir (защита от Path Traversal вида /../../.env), не отдаёт скрытые
// файлы, а браузер кэширует ответ на сутки — это снижает нагрузку на сервер.
export default function serveStatic(baseDir: string) {
    return express.static(baseDir, {
        dotfiles: 'deny',
        index: false,
        redirect: false,
        maxAge: '1d',
    })
}
