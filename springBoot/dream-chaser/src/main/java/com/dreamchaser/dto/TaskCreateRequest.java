package com.dreamchaser.dto;

import jakarta.validation.constraints.NotBlank;

public class TaskCreateRequest {
    @NotBlank(message = "任务名不能为空")
    private String name;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
