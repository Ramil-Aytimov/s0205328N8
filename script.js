// Строгий режим: запрещает неявные глобальные переменные и другие опасные конструкции
"use strict";

// Адрес формы на formcarry.com: замените YOUR_FORM_ID на свой идентификатор
// Адрес сервера, куда уходят данные формы (константа: значение не меняется)
const FORM_ENDPOINT = "https://formcarry.com/s/jefUjvne4YK";
// Ключ, под которым значения формы хранятся в LocalStorage браузера
const STORAGE_KEY = "feedbackFormData";
// Хэш, который добавляется к адресу страницы, когда форма открыта
const POPUP_HASH = "#feedback";
// Названия текстовых полей формы (совпадают с атрибутами name в HTML)
const FIELD_NAMES = ["fullname", "email", "phone", "organization", "message"];

// Главная функция: настраивает форму и все обработчики событий
function initFeedback() {
    // Находим нужные элементы страницы по их id
    const overlay = document.getElementById("popup");             // затемнённый фон с попапом
    const openButton = document.getElementById("open-form");      // кнопка открытия формы
    const closeButton = document.getElementById("close-form");    // кнопка-крестик
    const form = document.getElementById("feedback-form");        // сама форма
    const consent = document.getElementById("consent");           // чекбокс согласия
    const submitButton = document.getElementById("submit-button"); // кнопка «Отправить»
    const statusBox = document.getElementById("status");          // абзац для сообщений

    // Показ сообщения пользователю (type: info, success или error)
    function setStatus(message, type) {
        // Записываем текст сообщения
        statusBox.textContent = message;
        // Задаём CSS-класс: status-info, status-success или status-error (определяет цвет)
        statusBox.className = "status status-" + type;
        // Если текст пустой, абзац скрывается; иначе показывается
        statusBox.hidden = message === "";
    }

    // LocalStorage: сохранение текущих значений формы
    function saveValues() {
        // Пустой объект, в который соберём значения
        const data = {};

        // Для каждого текстового поля записываем его текущее значение
        FIELD_NAMES.forEach(function (name) {
            data[name] = form.elements[name].value;
        });
        // Состояние чекбокса: true (отмечен) или false
        data.consent = consent.checked;
        // try/catch: если хранилище недоступно (например, запрещено в браузере), сайт не сломается
        try {
            // LocalStorage хранит только строки, поэтому объект превращаем в JSON-текст
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (ignore) {
            // хранилище недоступно: форма работает без сохранения
        }
    }

    // LocalStorage: восстановление значений при загрузке страницы
    function restoreValues() {
        // Сюда попадут сохранённые данные (или null, если их нет)
        let data = null;

        try {
            // Читаем строку из хранилища и превращаем обратно в объект
            data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        } catch (ignore) {
            // Если данные повреждены или хранилище недоступно, считаем, что сохранённого нет
            data = null;
        }
        // Если сохранённых данных нет, выходим из функции
        if (!data) {
            return;
        }
        // Заполняем поля формы сохранёнными значениями
        FIELD_NAMES.forEach(function (name) {
            // Проверяем, что значение — строка (защита от испорченных данных)
            if (typeof data[name] === "string") {
                form.elements[name].value = data[name];
            }
        });
        // Восстанавливаем чекбокс: отмечен только если сохранено ровно true
        consent.checked = data.consent === true;
    }

    // LocalStorage: очистка после успешной отправки
    function clearSavedValues() {
        try {
            // Удаляем запись формы из хранилища
            localStorage.removeItem(STORAGE_KEY);
        } catch (ignore) {
            // нечего очищать
        }
    }

    // Показ и скрытие попапа (без изменения истории)
    function openPopup() {
        // Снимаем атрибут hidden: попап появляется
        overlay.hidden = false;
        // Класс no-scroll запрещает прокрутку страницы под попапом
        document.body.classList.add("no-scroll");
        // Ставим курсор в первое поле формы
        form.elements.fullname.focus();
    }

    function closePopup() {
        // Скрываем попап
        overlay.hidden = true;
        // Возвращаем прокрутку страницы
        document.body.classList.remove("no-scroll");
        // Убираем старое сообщение об успехе или ошибке
        setStatus("", "info");
        // Возвращаем фокус на кнопку открытия (удобно для клавиатуры)
        openButton.focus();
    }

    // History API: открытие формы добавляет запись в историю и меняет URL
    function showForm() {
        // Открываем, только если попап сейчас скрыт (защита от двойного добавления записи)
        if (overlay.hidden) {
            // Добавляем запись в историю: состояние {popup: true}, пустой заголовок, новый адрес с #feedback.
            // Страница при этом не перезагружается
            history.pushState({popup: true}, "", POPUP_HASH);
            // Показываем попап
            openPopup();
        }
    }

    // Закрытие формы возвращает на предыдущую запись истории
    function hideForm() {
        // Если текущая запись истории создана при открытии формы
        if (history.state && history.state.popup) {
            // Шаг назад: адрес снова без #feedback, сработает событие popstate, которое закроет попап
            history.back();
        } else {
            // Иначе закрываем попап напрямую
            closePopup();
        }
    }

    // Отправка данных на сервер без перезагрузки страницы
    function sendForm(event) {
        // Объект с данными, которые уйдут на сервер
        const payload = {};

        // Отменяем стандартную отправку формы (она перезагрузила бы страницу)
        event.preventDefault();
        // Проверяем обязательные поля и форматы средствами браузера; при ошибке браузер покажет подсказку
        if (!form.reportValidity()) {
            return;
        }
        // Копируем значения полей, убрав пробелы по краям
        FIELD_NAMES.forEach(function (name) {
            payload[name] = form.elements[name].value.trim();
        });
        // Фиксируем факт согласия (без галочки форма не пройдёт проверку выше)
        payload.consent = "yes";

        // Блокируем кнопку, чтобы нельзя было отправить дважды подряд
        submitButton.disabled = true;
        // Показываем сообщение о процессе
        setStatus("Отправка...", "info");

        // fetch отправляет запрос на сервер и возвращает промис (результат придёт позже)
        fetch(FORM_ENDPOINT, {
            method: "POST", // отправка данных
            headers: {
                "Accept": "application/json",        // ждём ответ в формате JSON
                "Content-Type": "application/json"   // отправляем данные в формате JSON
            },
            body: JSON.stringify(payload) // объект превращаем в текст JSON
        }).then(function (response) {
            // Выполнится, когда сервер ответил. response.ok равен false при кодах ошибок (400, 500 и т. д.)
            if (!response.ok) {
                // Выбрасываем ошибку: управление перейдёт в блок catch ниже
                throw new Error("HTTP " + response.status);
            }
            // Успех: очищаем поля формы
            form.reset();
            // Удаляем сохранённые данные из LocalStorage
            clearSavedValues();
            // Сообщаем пользователю об успешной отправке
            setStatus("Спасибо! Сообщение отправлено.", "success");
        }).catch(function () {
            // Сработает при ошибке сети или ошибке сервера: показываем сообщение об ошибке
            setStatus("Не удалось отправить сообщение. Попробуйте ещё раз позже.", "error");
        }).finally(function () {
            // Выполнится в любом случае: снова включаем кнопку
            submitButton.disabled = false;
        });
    }

    // Клик по кнопке «Обратная связь» открывает форму
    openButton.addEventListener("click", showForm);
    // Клик по крестику закрывает форму
    closeButton.addEventListener("click", hideForm);

    // Клик по тёмному фону вне формы закрывает попап
    overlay.addEventListener("click", function (event) {
        // event.target — элемент, по которому кликнули; закрываем, только если это сам фон, а не окно формы
        if (event.target === overlay) {
            hideForm();
        }
    });

    // Клавиша Escape закрывает попап
    document.addEventListener("keydown", function (event) {
        // Реагируем только на Escape и только если попап открыт
        if (event.key === "Escape" && !overlay.hidden) {
            hideForm();
        }
    });

    // Кнопки «Назад» и «Вперёд» в браузере открывают и закрывают форму
    window.addEventListener("popstate", function () {
        // popstate срабатывает при перемещении по истории; смотрим на адрес
        if (window.location.hash === POPUP_HASH) {
            // В адресе есть #feedback: форма должна быть открыта
            openPopup();
        } else {
            // Хэша нет: форма должна быть закрыта
            closePopup();
        }
    });

    // Любой ввод в поля или смена чекбокса сразу сохраняется в LocalStorage
    form.addEventListener("input", saveValues);
    form.addEventListener("change", saveValues);
    // Отправка формы (кнопка «Отправить» или Enter) выполняется через fetch
    form.addEventListener("submit", sendForm);

    // При загрузке страницы подставляем ранее сохранённые значения
    restoreValues();

    // Страница открыта по ссылке с #feedback: сначала сбрасываем адрес,
    // затем открываем форму обычным способом, чтобы «Назад» оставался на сайте
    if (window.location.hash === POPUP_HASH) {
        // replaceState заменяет текущую запись истории на адрес без хэша (новая запись не создаётся)
        history.replaceState(null, "", window.location.pathname + window.location.search);
        // Открываем форму: добавляется запись с #feedback, и «Назад» теперь ведёт на страницу без формы
        showForm();
    }
}

// Запускаем настройку после того, как браузер построил DOM (все элементы страницы)
document.addEventListener("DOMContentLoaded", initFeedback);
