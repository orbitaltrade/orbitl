import { useState, useEffect, useRef, useCallback } from "react";

const HORN_SOUND = "data:audio/wav;base64,UklGRkQnAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YSAnAACAf4B/gH+Af4B/gH+Af4B/gH+Af6CgoKCgoKCgoKCgoKCgoKCgoKCgoMDAwMDAwMDAwMDAwMDAwMDAwMDA4ODg4ODg4ODg4ODg4ODg4ODg4ODw8PDw8PDw8PDw8PDw8PDw8PDw8Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4////////////////+/v7+/v7+/v7+/v7+/v7+/v7+/v79/f39/f39/f39/f39/f39/f39/f38/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8+/v7+/v7+/v7+/v7+/v7+/v7+/v7++vr6+vr6+vr6+vr6+vr6+vr6+vr6+fn5+fn5+fn5+fn5+fn5+fn5+fn59fX19fX19fX19fX19fX19fX19fXx8fHx8fHx8fHx8fHx8fHx8fHx8e3t7e3t7e3t7e3t7e3t7e3t7e3p6enp6enp6enp6enp6enp6enp6eXl5eXl5eXl5eXl5eXl5eXl5eXl4eHh4eHh4eHh4eHh4eHh4eHh4d3d3d3d3d3d3d3d3d3d3d3d3d3Z2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dXV1dXV1dXV1dXV1dXV1dXV1dXV0dHR0dHR0dHR0dHR0dHR0dHR0c3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3NycnJycnJycnJycnJycnJycnJycnJxcXFxcXFxcXFxcXFxcXFxcXFxcXBwcHBwcHBwcHBwcHBwcHBwcHBwb29vb29vb29vb29vb29vb29vb25ubm5ubm5ubm5ubm5ubm5ubm5tbW1tbW1tbW1tbW1tbW1tbW1tbWxsbGxsbGxsbGxsbGxsbGxsbGxra2tra2tra2tra2tra2tra2tra2tqampqampqampqampqampqampqamlpaWlpaWlpaWlpaWlpaWlpaWlpaWhoaGhoaGhoaGhoaGhoaGhoaGhoZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dmZmZmZmZmZmZmZmZmZmZmZmZmZmVlZWVlZWVlZWVlZWVlZWVlZWVkZGRkZGRkZGRkZGRkZGRkZGRkZGNjY2NjY2NjY2NjY2NjY2NjY2NjYmJiYmJiYmJiYmJiYmJiYmJiYmJhYWFhYWFhYWFhYWFhYWFhYWFhYGBgYGBgYGBgYGBgYGBgYGBgYGBfX19fX19fX19fX19fX19fX19fX15eXl5eXl5eXl5eXl5eXl5eXl5eXV1dXV1dXV1dXV1dXV1dXV1dXVxcXFxcXFxcXFxcXFxcXFxcXFxcW1tbW1tbW1tbW1tbW1tbW1tbW1taWlpaWlpaWlpaWlpaWlpaWlpaWllZWVlZWVlZWVlZWVlZWVlZWVlZWFhYWFhYWFhYWFhYWFhYWFhYWFhXV1dXV1dXV1dXV1dXV1dXV1dXV1ZWVlZWVlZWVlZWVlZWVlZWVlZWVVVVVVVVVVVVVVVVVVVVVVVVVVVUVFRUVFRUVFRUVFRUVFRUVFRUVFNTU1NTU1NTU1NTU1NTU1NTU1NTUlJSUlJSUlJSUlJSUlJSUlJSUlJRUVFRUVFRUVFRUVFRUVFRUVFRUVBQUFBQUFBQUFBQUFBQUFBQUFBQT09PT09PT09PT09PT09PT09PT09PTw8PDw8PDw8PDw8PDw8PDw8PDw7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo5OTk5OTk5OTk5OTk5OTk5OTk5OTg4ODg4ODg4ODg4ODg4ODg4ODg3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc2NjY2NjY2NjY2NjY2NjY2NjY2NjU1NTU1NTU1NTU1NTU1NTU1NTU1NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDMzMzMzMzMzMzMzMzMzMzMzMzMzMjIyMjIyMjIyMjIyMjIyMjIyMjIxMTExMTExMTExMTExMTExMTExMTAwMDAwMDAwMDAwMDAwMDAwMDAwLy8vLy8vLy8vLy8vLy8vLy8vLy4uLi4uLi4uLi4uLi4uLi4uLi4tLS0tLS0tLS0tLS0tLS0tLS0tLCwsLCwsLCwsLCwsLCwsLCwsLCsrKysrKysrKysrKysrKysrKysqKioqKioqKioqKioqKioqKioqKikpKSkpKSkpKSkpKSkpKSkpKSkoKCgoKCgoKCgoKCgoKCgoKCgoJycnJycnJycnJycnJycnJycnJycmJiYmJiYmJiYmJiYmJiYmJiYmJiUlJSUlJSUlJSUlJSUlJSUlJSUkJCQkJCQkJCQkJCQkJCQkJCQkIyMjIyMjIyMjIyMjIyMjIyMjIyMiIiIiIiIiIiIiIiIiIiIiIiIiIiEhISEhISEhISEhISEhISEhISEgICAgICAgICAgICAgICAgICAgICAfHx8fHx8fHx8fHx8fHx8fHx8fHh4eHh4eHh4eHh4eHh4eHh4eHh0dHR0dHR0dHR0dHR0dHR0dHR0dHBwcHBwcHBwcHBwcHBwcHBwcHBwbGxsbGxsbGxsbGxsbGxsbGxsbGhoaGhoaGhoaGhoaGhoaGhoaGhkZGRkZGRkZGRkZGRkZGRkZGRkZGBgYGBgYGBgYGBgYGBgYGBgYGBcXFxcXFxcXFxcXFxcXFxcXFxcXFhYWFhYWFhYWFhYWFhYWFhYWFhUVFRUVFRUVFRUVFRUVFRUVFRUVFBQUFBQUFBQUFBQUFBQUFBQUFBMTExMTExMTExMTExMTExMTExMTEhISEhISEhISEhISEhISEhISEhERERERERERERERERERERERERERERAQEBAQEBAQEBAQEBAQEBAQEBAQDw8PDw8PDw8PDw8PDw8PDw8PDw4ODg4ODg4ODg4ODg4ODg4ODg4NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDAwMDAwMDAwMDAwMDAwMDAwMDAsLCwsLCwsLCwsLCwsLCwsLCwsLCgoKCgoKCgoKCgoKCgoKCgoKCgkJCQkJCQkJCQkJCQkJCQkJCQkICAgICAgICAgICAgICAgICAgICAcHBwcHBwcHBwcHBwcHBwcHBwcHBgYGBgYGBgYGBgYGBgYGBgYGBgYGBQUFBQUFBQUFBQUFBQUFBQUFBQQEBAQEBAQEBAQEBAQEBAQEBAQDAwMDAwMDAwMDAwMDAwMDAwMDAgICAgICAgICAgICAgICAgICAgICAQEBAQEBAQEBAQEBAQEBAQEBAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af6CgoKCgoKCgoKCgoKCgoKCgoKCgoMDAwMDAwMDAwMDAwMDAwMDAwMDA4ODg4ODg4ODg4ODg4ODg4ODg4ODw8PDw8PDw8PDw8PDw8PDw8PDw8Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4////////////////+/v7+/v7+/v7+/v7+/v7+/v7+/v79/f39/f39/f39/f39/f39/f39/f38/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8+/v7+/v7+/v7+/v7+/v7+/v7+/v7++vr6+vr6+vr6+vr6+vr6+vr6+vr6+fn5+fn5+fn5+fn5+fn5+fn5+fn59fX19fX19fX19fX19fX19fX19fXx8fHx8fHx8fHx8fHx8fHx8fHx8e3t7e3t7e3t7e3t7e3t7e3t7e3p6enp6enp6enp6enp6enp6enp6eXl5eXl5eXl5eXl5eXl5eXl5eXl4eHh4eHh4eHh4eHh4eHh4eHh4d3d3d3d3d3d3d3d3d3d3d3d3d3Z2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dXV1dXV1dXV1dXV1dXV1dXV1dXV0dHR0dHR0dHR0dHR0dHR0dHR0c3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3NycnJycnJycnJycnJycnJycnJycnJxcXFxcXFxcXFxcXFxcXFxcXFxcXBwcHBwcHBwcHBwcHBwcHBwcHBwb29vb29vb29vb29vb29vb29vb25ubm5ubm5ubm5ubm5ubm5ubm5tbW1tbW1tbW1tbW1tbW1tbW1tbWxsbGxsbGxsbGxsbGxsbGxsbGxra2tra2tra2tra2tra2tra2tra2tqampqampqampqampqampqampqamlpaWlpaWlpaWlpaWlpaWlpaWlpaWhoaGhoaGhoaGhoaGhoaGhoaGhoZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dmZmZmZmZmZmZmZmZmZmZmZmZmZmVlZWVlZWVlZWVlZWVlZWVlZWVkZGRkZGRkZGRkZGRkZGRkZGRkZGNjY2NjY2NjY2NjY2NjY2NjY2NjYmJiYmJiYmJiYmJiYmJiYmJiYmJhYWFhYWFhYWFhYWFhYWFhYWFhYGBgYGBgYGBgYGBgYGBgYGBgYGBfX19fX19fX19fX19fX19fX19fX15eXl5eXl5eXl5eXl5eXl5eXl5eXV1dXV1dXV1dXV1dXV1dXV1dXVxcXFxcXFxcXFxcXFxcXFxcXFxcW1tbW1tbW1tbW1tbW1tbW1tbW1taWlpaWlpaWlpaWlpaWlpaWlpaWllZWVlZWVlZWVlZWVlZWVlZWVlZWFhYWFhYWFhYWFhYWFhYWFhYWFhXV1dXV1dXV1dXV1dXV1dXV1dXV1ZWVlZWVlZWVlZWVlZWVlZWVlZWVVVVVVVVVVVVVVVVVVVVVVVVVVVUVFRUVFRUVFRUVFRUVFRUVFRUVFNTU1NTU1NTU1NTU1NTU1NTU1NTUlJSUlJSUlJSUlJSUlJSUlJSUlJRUVFRUVFRUVFRUVFRUVFRUVFRUVBQUFBQUFBQUFBQUFBQUFBQUFBQT09PT09PT09PT09PT09PT09PT09PTw8PDw8PDw8PDw8PDw8PDw8PDw7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo5OTk5OTk5OTk5OTk5OTk5OTk5OTg4ODg4ODg4ODg4ODg4ODg4ODg3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc2NjY2NjY2NjY2NjY2NjY2NjY2NjU1NTU1NTU1NTU1NTU1NTU1NTU1NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDMzMzMzMzMzMzMzMzMzMzMzMzMzMjIyMjIyMjIyMjIyMjIyMjIyMjIxMTExMTExMTExMTExMTExMTExMTAwMDAwMDAwMDAwMDAwMDAwMDAwLy8vLy8vLy8vLy8vLy8vLy8vLy4uLi4uLi4uLi4uLi4uLi4uLi4tLS0tLS0tLS0tLS0tLS0tLS0tLCwsLCwsLCwsLCwsLCwsLCwsLCsrKysrKysrKysrKysrKysrKysqKioqKioqKioqKioqKioqKioqKikpKSkpKSkpKSkpKSkpKSkpKSkoKCgoKCgoKCgoKCgoKCgoKCgoJycnJycnJycnJycnJycnJycnJycmJiYmJiYmJiYmJiYmJiYmJiYmJiUlJSUlJSUlJSUlJSUlJSUlJSUkJCQkJCQkJCQkJCQkJCQkJCQkIyMjIyMjIyMjIyMjIyMjIyMjIyMiIiIiIiIiIiIiIiIiIiIiIiIiIiEhISEhISEhISEhISEhISEhISEgICAgICAgICAgICAgICAgICAgICAfHx8fHx8fHx8fHx8fHx8fHx8fHh4eHh4eHh4eHh4eHh4eHh4eHh0dHR0dHR0dHR0dHR0dHR0dHR0dHBwcHBwcHBwcHBwcHBwcHBwcHBwbGxsbGxsbGxsbGxsbGxsbGxsbGhoaGhoaGhoaGhoaGhoaGhoaGhkZGRkZGRkZGRkZGRkZGRkZGRkZGBgYGBgYGBgYGBgYGBgYGBgYGBcXFxcXFxcXFxcXFxcXFxcXFxcXFhYWFhYWFhYWFhYWFhYWFhYWFhUVFRUVFRUVFRUVFRUVFRUVFRUVFBQUFBQUFBQUFBQUFBQUFBQUFBMTExMTExMTExMTExMTExMTExMTEhISEhISEhISEhISEhISEhISEhERERERERERERERERERERERERERERAQEBAQEBAQEBAQEBAQEBAQEBAQDw8PDw8PDw8PDw8PDw8PDw8PDw4ODg4ODg4ODg4ODg4ODg4ODg4NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDAwMDAwMDAwMDAwMDAwMDAwMDAsLCwsLCwsLCwsLCwsLCwsLCwsLCgoKCgoKCgoKCgoKCgoKCgoKCgkJCQkJCQkJCQkJCQkJCQkJCQkICAgICAgICAgICAgICAgICAgICAcHBwcHBwcHBwcHBwcHBwcHBwcHBgYGBgYGBgYGBgYGBgYGBgYGBgYGBQUFBQUFBQUFBQUFBQUFBQUFBQQEBAQEBAQEBAQEBAQEBAQEBAQDAwMDAwMDAwMDAwMDAwMDAwMDAgICAgICAgICAgICAgICAgICAgICAQEBAQEBAQEBAQEBAQEBAQEBAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af6CgoKCgoKCgoKCgoKCgoKCgoKCgoMDAwMDAwMDAwMDAwMDAwMDAwMDA4ODg4ODg4ODg4ODg4ODg4ODg4ODw8PDw8PDw8PDw8PDw8PDw8PDw8Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4////////////////+/v7+/v7+/v7+/v7+/v7+/v7+/v79/f39/f39/f39/f39/f39/f39/f38/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8+/v7+/v7+/v7+/v7+/v7+/v7+/v7++vr6+vr6+vr6+vr6+vr6+vr6+vr6+fn5+fn5+fn5+fn5+fn5+fn5+fn59fX19fX19fX19fX19fX19fX19fXx8fHx8fHx8fHx8fHx8fHx8fHx8e3t7e3t7e3t7e3t7e3t7e3t7e3p6enp6enp6enp6enp6enp6enp6eXl5eXl5eXl5eXl5eXl5eXl5eXl4eHh4eHh4eHh4eHh4eHh4eHh4d3d3d3d3d3d3d3d3d3d3d3d3d3Z2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dXV1dXV1dXV1dXV1dXV1dXV1dXV0dHR0dHR0dHR0dHR0dHR0dHR0c3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3NycnJycnJycnJycnJycnJycnJycnJxcXFxcXFxcXFxcXFxcXFxcXFxcXBwcHBwcHBwcHBwcHBwcHBwcHBwb29vb29vb29vb29vb29vb29vb25ubm5ubm5ubm5ubm5ubm5ubm5tbW1tbW1tbW1tbW1tbW1tbW1tbWxsbGxsbGxsbGxsbGxsbGxsbGxra2tra2tra2tra2tra2tra2tra2tqampqampqampqampqampqampqamlpaWlpaWlpaWlpaWlpaWlpaWlpaWhoaGhoaGhoaGhoaGhoaGhoaGhoZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dmZmZmZmZmZmZmZmZmZmZmZmZmZmVlZWVlZWVlZWVlZWVlZWVlZWVkZGRkZGRkZGRkZGRkZGRkZGRkZGNjY2NjY2NjY2NjY2NjY2NjY2NjYmJiYmJiYmJiYmJiYmJiYmJiYmJhYWFhYWFhYWFhYWFhYWFhYWFhYGBgYGBgYGBgYGBgYGBgYGBgYGBfX19fX19fX19fX19fX19fX19fX15eXl5eXl5eXl5eXl5eXl5eXl5eXV1dXV1dXV1dXV1dXV1dXV1dXVxcXFxcXFxcXFxcXFxcXFxcXFxcW1tbW1tbW1tbW1tbW1tbW1tbW1taWlpaWlpaWlpaWlpaWlpaWlpaWllZWVlZWVlZWVlZWVlZWVlZWVlZWFhYWFhYWFhYWFhYWFhYWFhYWFhXV1dXV1dXV1dXV1dXV1dXV1dXV1ZWVlZWVlZWVlZWVlZWVlZWVlZWVVVVVVVVVVVVVVVVVVVVVVVVVVVUVFRUVFRUVFRUVFRUVFRUVFRUVFNTU1NTU1NTU1NTU1NTU1NTU1NTUlJSUlJSUlJSUlJSUlJSUlJSUlJRUVFRUVFRUVFRUVFRUVFRUVFRUVBQUFBQUFBQUFBQUFBQUFBQUFBQT09PT09PT09PT09PT09PT09PT09PTw8PDw8PDw8PDw8PDw8PDw8PDw7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozo6Ojo6Ojo6Ojo6Ojo6Ojo6Ojo5OTk5OTk5OTk5OTk5OTk5OTk5OTg4ODg4ODg4ODg4ODg4ODg4ODg3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc2NjY2NjY2NjY2NjY2NjY2NjY2NjU1NTU1NTU1NTU1NTU1NTU1NTU1NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDMzMzMzMzMzMzMzMzMzMzMzMzMzMjIyMjIyMjIyMjIyMjIyMjIyMjIxMTExMTExMTExMTExMTExMTExMTAwMDAwMDAwMDAwMDAwMDAwMDAwLy8vLy8vLy8vLy8vLy8vLy8vLy4uLi4uLi4uLi4uLi4uLi4uLi4tLS0tLS0tLS0tLS0tLS0tLS0tLCwsLCwsLCwsLCwsLCwsLCwsLCsrKysrKysrKysrKysrKysrKysqKioqKioqKioqKioqKioqKioqKikpKSkpKSkpKSkpKSkpKSkpKSkoKCgoKCgoKCgoKCgoKCgoKCgoJycnJycnJycnJycnJycnJycnJycmJiYmJiYmJiYmJiYmJiYmJiYmJiUlJSUlJSUlJSUlJSUlJSUlJSUkJCQkJCQkJCQkJCQkJCQkJCQkIyMjIyMjIyMjIyMjIyMjIyMjIyMiIiIiIiIiIiIiIiIiIiIiIiIiIiEhISEhISEhISEhISEhISEhISEgICAgICAgICAgICAgICAgICAgICAfHx8fHx8fHx8fHx8fHx8fHx8fHh4eHh4eHh4eHh4eHh4eHh4eHh0dHR0dHR0dHR0dHR0dHR0dHR0dHBwcHBwcHBwcHBwcHBwcHBwcHBwbGxsbGxsbGxsbGxsbGxsbGxsbGhoaGhoaGhoaGhoaGhoaGhoaGhkZGRkZGRkZGRkZGRkZGRkZGRkZGBgYGBgYGBgYGBgYGBgYGBgYGBcXFxcXFxcXFxcXFxcXFxcXFxcXFhYWFhYWFhYWFhYWFhYWFhYWFhUVFRUVFRUVFRUVFRUVFRUVFRUVFBQUFBQUFBQUFBQUFBQUFBQUFBMTExMTExMTExMTExMTExMTExMTEhISEhISEhISEhISEhISEhISEhERERERERERERERERERERERERERERAQEBAQEBAQEBAQEBAQEBAQEBAQDw8PDw8PDw8PDw8PDw8PDw8PDw4ODg4ODg4ODg4ODg4ODg4ODg4NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDAwMDAwMDAwMDAwMDAwMDAwMDAsLCwsLCwsLCwsLCwsLCwsLCwsLCgoKCgoKCgoKCgoKCgoKCgoKCgkJCQkJCQkJCQkJCQkJCQkJCQkICAgICAgICAgICAgICAgICAgICAcHBwcHBwcHBwcHBwcHBwcHBwcHBgYGBgYGBgYGBgYGBgYGBgYGBgYGBQUFBQUFBQUFBQUFBQUFBQUFBQQEBAQEBAQEBAQEBAQEBAQEBAQDAwMDAwMDAwMDAwMDAwMDAwMDAgICAgICAgICAgICAgICAgICAgICAQEBAQEBAQEBAQEBAQEBAQEBAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

interface MarketAlertSettings {
  alertEnabled: boolean;
  alertTimes: string[];
  soundEnabled: boolean;
}

interface UseMarketAlertsReturn {
  settings: MarketAlertSettings;
  setAlertEnabled: (enabled: boolean) => void;
  setAlertTimes: (times: string[]) => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleAlertTime: (time: string) => void;
  playTestSound: () => void;
  triggeredAlerts: string[];
}

export function useMarketAlerts(): UseMarketAlertsReturn {
  const [alertEnabled, setAlertEnabled] = useState(() => {
    const saved = localStorage.getItem("marketOpenAlertEnabled");
    return saved === "true";
  });

  const [alertTimes, setAlertTimes] = useState<string[]>(() => {
    const saved = localStorage.getItem("marketOpenAlertTimes");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return ["15"];
      }
    }
    return ["15"];
  });

  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("marketOpenSoundEnabled");
    return saved !== "false";
  });

  const [triggeredAlerts, setTriggeredAlerts] = useState<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastCheckedMinuteRef = useRef<number>(-1);

  useEffect(() => {
    audioRef.current = new Audio(HORN_SOUND);
    audioRef.current.volume = 0.7;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("marketOpenAlertEnabled", String(alertEnabled));
  }, [alertEnabled]);

  useEffect(() => {
    localStorage.setItem("marketOpenAlertTimes", JSON.stringify(alertTimes));
  }, [alertTimes]);

  useEffect(() => {
    localStorage.setItem("marketOpenSoundEnabled", String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (!alertEnabled) {
      setTriggeredAlerts([]);
      return;
    }

    const checkAlerts = () => {
      const now = new Date();
      const etOptions: Intl.DateTimeFormatOptions = {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "numeric",
        hour12: false,
      };
      const etTime = now.toLocaleString("en-US", etOptions);
      const [hourStr, minuteStr] = etTime.split(":");
      const hour = parseInt(hourStr, 10);
      const minute = parseInt(minuteStr, 10);

      if (minute === lastCheckedMinuteRef.current) {
        return;
      }
      lastCheckedMinuteRef.current = minute;

      const marketOpenHour = 9;
      const marketOpenMinute = 30;
      const totalMinutesToOpen = (marketOpenHour * 60 + marketOpenMinute) - (hour * 60 + minute);

      if (totalMinutesToOpen <= 0 || totalMinutesToOpen > 60) {
        return;
      }

      const matchingAlerts = alertTimes.filter(alertMinutes => {
        const mins = parseInt(alertMinutes, 10);
        return totalMinutesToOpen === mins;
      });

      matchingAlerts.forEach(alertTime => {
        const todayKey = `${now.toDateString()}-${alertTime}`;
        if (!triggeredAlerts.includes(todayKey)) {
          setTriggeredAlerts(prev => [...prev, todayKey]);
          
          if (soundEnabled && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          }

          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("ORBITL Market Alert", {
              body: `Market opens in ${alertTime} minute${alertTime === "1" ? "" : "s"}!`,
              icon: "/favicon.ico",
            });
          }
        }
      });
    };

    checkAlerts();
    const interval = setInterval(checkAlerts, 10000);
    return () => clearInterval(interval);
  }, [alertEnabled, alertTimes, soundEnabled, triggeredAlerts]);

  const toggleAlertTime = useCallback((time: string) => {
    setAlertTimes(prev => {
      if (prev.includes(time)) {
        if (prev.length === 1) return prev;
        return prev.filter(t => t !== time);
      }
      return [...prev, time];
    });
  }, []);

  const playTestSound = useCallback(() => {
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }, [soundEnabled]);

  return {
    settings: {
      alertEnabled,
      alertTimes,
      soundEnabled,
    },
    setAlertEnabled,
    setAlertTimes,
    setSoundEnabled,
    toggleAlertTime,
    playTestSound,
    triggeredAlerts,
  };
}

export function play920Sound() {
  const audio = new Audio(HORN_SOUND);
  audio.volume = 0.7;
  audio.play().catch(() => {});
}
