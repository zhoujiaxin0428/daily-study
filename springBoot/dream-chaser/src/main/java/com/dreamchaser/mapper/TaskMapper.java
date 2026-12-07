package com.dreamchaser.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.dreamchaser.entity.Task;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface TaskMapper extends BaseMapper<Task> {

    @Select("""
        SELECT *
        FROM task
        WHERE id = #{id}
        AND user_id = #{userId}
        FOR UPDATE
        """)
    Task selectByIdAndUserIdForUpdate(
            @Param("id") Integer id,
            @Param("userId") Long userId
    );
}