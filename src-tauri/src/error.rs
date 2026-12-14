use serde::{Serialize, Serializer};

/// То, что видит фронт: `{ kind, message }`. Отдельная структура, потому что
/// `AppError` не `Clone` (внутри `io::Error`), а `emit` требует `Clone`.
#[derive(Debug, Clone, Serialize)]
pub struct ErrorPayload {
    pub kind: &'static str,
    pub message: String,
}

/// Единый тип ошибки для всех команд.
///
/// На фронт уходит объектом `{ kind, message }`: `kind` годится для логики,
/// `message` показывается пользователю как есть.
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("Не удалось прочитать или записать файл заметок: {0}")]
    Io(#[from] std::io::Error),

    #[error("Файл заметок повреждён и не может быть прочитан: {0}")]
    Corrupted(serde_json::Error),

    #[error("Не удалось сериализовать заметки: {0}")]
    Serialize(serde_json::Error),

    #[error("Заметка не найдена (id: {0})")]
    NotFound(String),

    #[error("Хранилище заметок недоступно после внутренней ошибки")]
    StorePoisoned,

    #[error("Системные часы показывают время раньше 1970 года")]
    Clock,
}

impl AppError {
    pub fn payload(&self) -> ErrorPayload {
        ErrorPayload {
            kind: self.kind(),
            message: self.to_string(),
        }
    }

    fn kind(&self) -> &'static str {
        match self {
            AppError::Io(_) => "io",
            AppError::Corrupted(_) => "corrupted",
            AppError::Serialize(_) => "serialize",
            AppError::NotFound(_) => "not_found",
            AppError::StorePoisoned => "store_poisoned",
            AppError::Clock => "clock",
        }
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        self.payload().serialize(serializer)
    }
}

pub type AppResult<T> = Result<T, AppError>;
