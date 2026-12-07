package com.dreamchaser.common;

public class Result <T>{
    private Integer code;

    private String message;

    private T data;

    public Result(Integer code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
    }

    // 获取 code
    public Integer getCode() {
        return code;
    }

    // 修改 code
    public void setCode(Integer code) {
        this.code = code;
    }

    // 获取 message
    public String getMessage() {
        return message;
    }

    // 修改 message
    public void setMessage(String message) {
        this.message = message;
    }

    // 获取 data
    public T getData() {
        return data;
    }

    // 修改 data
    public void setData(T data) {
        this.data = data;
    }

    // 成功响应
    public static <T> Result<T> success(T data) {
        return new Result<>(200, "操作成功", data);
    }

    // 失败响应
    public static <T> Result<T> error(Integer code, String message) {
        return new Result<>(code, message, null);
    }

}
