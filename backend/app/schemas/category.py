from pydantic import Field

from app.schemas.common import InputModel, ORMModel


class CategoryCreate(InputModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=255)


class CategoryUpdate(InputModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=255)


class CategoryRead(ORMModel):
    id: int
    name: str
    description: str | None