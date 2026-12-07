package com.dreamchaser.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class TaskLockUpdateRequest {

    @NotBlank(message = "任务名称不能为空")
    private String name;

    @NotNull(message = "完成状态不能为空")
    private Boolean completed;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Boolean getCompleted() {
        return completed;
    }

    public void setCompleted(Boolean completed) {
        this.completed = completed;
    }
}