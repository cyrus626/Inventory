from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict

T = TypeVar("T")

class ORMModel(BaseModel):
    """Base for response schemas: can be built straight from SQLAlchemy objects."""

    model_config = ConfigDict(from_attributes=True)


class InputModel(BaseModel):
    """Base for request schemas: trims whitespace from all strings."""

    model_config = ConfigDict(str_strip_whitespace=True)

class Page(BaseModel, Generic[T]):
    """Wrapper for list endpoints: the items plus what the frontend needs for page numbers."""

    items: list[T]
    total: int
    skip: int
    limit: int